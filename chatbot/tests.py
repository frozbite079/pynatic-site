import json
from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.urls import reverse

from world.models import BlogPost, CaseStudy

from .knowledge import build_routes, system_prompt
from .models import ChatConversation, ChatMessage
from .views import TagFilter


class FakeUpstream:
    def __init__(self, chunks):
        self.lines = [f'data: {json.dumps({"choices": [{"delta": {"content": c}}]})}\n'.encode() for c in chunks]
        self.lines.append(b'data: [DONE]\n')
        self.closed = False

    def __iter__(self):
        return iter(self.lines)

    def close(self):
        self.closed = True


def events(res):
    body = b''.join(res.streaming_content).decode()
    return [json.loads(chunk[6:]) for chunk in body.split('\n\n') if chunk.startswith('data: ')]


@override_settings(SARVAM_API_KEY='test-key')
class ChatApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.url = reverse('chatbot:chat')

    def post(self, messages, **extra):
        return self.client.post(self.url, json.dumps({'messages': messages, 'page': '/', **extra}), content_type='application/json')

    def test_streams_text_and_returns_a_validated_page_to_open(self):
        up = FakeUpstream(['Sure, opening the Desk', 'top page. [[op', 'en:/classic/services/desktop/]]'])
        with mock.patch('chatbot.views.urllib.request.urlopen', return_value=up) as urlopen:
            res = self.post([{'role': 'user', 'content': 'show me desktop apps'}])
        evs = events(res)
        text = ''.join(e.get('t', '') for e in evs)
        self.assertEqual(text.strip(), 'Sure, opening the Desktop page.')
        self.assertNotIn('[[', text)
        self.assertEqual(evs[-1]['open']['path'], '/classic/services/desktop/')
        self.assertTrue(up.closed)
        sent = json.loads(urlopen.call_args[0][0].data)
        self.assertEqual(sent['model'], 'sarvam-105b')
        self.assertEqual(sent['reasoning_effort'], 'low')
        self.assertIn('Desktop Application', sent['messages'][0]['content'])
        self.assertEqual(urlopen.call_args[0][0].get_header('Api-subscription-key'), 'test-key')

    def test_bare_topic_word_opens_its_page_even_without_a_model_tag(self):
        with mock.patch('chatbot.views.urllib.request.urlopen', return_value=FakeUpstream(['We offer four services.'])):
            evs = events(self.post([{'role': 'user', 'content': 'Services?'}]))
        self.assertEqual(evs[-1]['open']['path'], '/classic/services/')
        with mock.patch('chatbot.views.urllib.request.urlopen', return_value=FakeUpstream(['Hi there!'])):
            evs = events(self.post([{'role': 'user', 'content': 'hello'}]))
        self.assertIsNone(evs[-1]['open'])

    def test_empty_model_reply_becomes_an_error(self):
        with mock.patch('chatbot.views.urllib.request.urlopen', return_value=FakeUpstream(['  '])):
            evs = events(self.post([{'role': 'user', 'content': 'hello'}]))
        self.assertIn('try again', evs[-1]['error'])
        self.assertFalse(any(e.get('done') for e in evs))

    def test_unknown_or_foreign_paths_are_never_opened(self):
        for bad in ('/dashboard/', 'https://evil.example/', '/classic/blog/not-a-real-post/'):
            with mock.patch('chatbot.views.urllib.request.urlopen', return_value=FakeUpstream([f'Go [[open:{bad}]]'])):
                evs = events(self.post([{'role': 'user', 'content': 'hi'}]))
            self.assertIsNone(evs[-1]['open'], bad)

    def test_previous_navigation_is_replayed_to_the_model_as_a_tag(self):
        history = [
            {'role': 'user', 'content': 'open the 3d world'},
            {'role': 'assistant', 'content': 'Opening it.', 'open': '/world/'},
            {'role': 'user', 'content': 'thanks'},
        ]
        with mock.patch('chatbot.views.urllib.request.urlopen', return_value=FakeUpstream(['You are welcome'])) as urlopen:
            events(self.post(history))
        sent = json.loads(urlopen.call_args[0][0].data)['messages']
        self.assertEqual(sent[2]['content'], 'Opening it.\n[[open:/world/]]')

    def test_rejects_bad_requests_and_missing_key(self):
        self.assertEqual(self.post([]).status_code, 400)
        self.assertEqual(self.post([{'role': 'assistant', 'content': 'x'}]).status_code, 400)
        self.assertEqual(self.client.get(self.url).status_code, 405)
        with override_settings(SARVAM_API_KEY=''):
            self.assertEqual(self.post([{'role': 'user', 'content': 'hi'}]).status_code, 503)

    def test_rate_limit(self):
        with mock.patch('chatbot.views.urllib.request.urlopen', side_effect=lambda *a, **k: FakeUpstream(['ok'])):
            codes = [self.post([{'role': 'user', 'content': 'hi'}]).status_code for _ in range(22)]
        self.assertEqual(codes[:20], [200] * 20)
        self.assertEqual(codes[20:], [429, 429])

    def test_rate_limit_is_per_visitor_behind_the_nginx_proxy(self):
        msg = [{'role': 'user', 'content': 'hi'}]
        with mock.patch('chatbot.views.urllib.request.urlopen', side_effect=lambda *a, **k: FakeUpstream(['ok'])):
            for _ in range(21):
                self.client.post(self.url, json.dumps({'messages': msg, 'page': '/'}), content_type='application/json',
                                 headers={'X-Real-IP': '203.0.113.5'})
            blocked = self.client.post(self.url, json.dumps({'messages': msg, 'page': '/'}), content_type='application/json',
                                       headers={'X-Real-IP': '203.0.113.5'})
            other = self.client.post(self.url, json.dumps({'messages': msg, 'page': '/'}), content_type='application/json',
                                     headers={'X-Real-IP': '203.0.113.9'})
        self.assertEqual((blocked.status_code, other.status_code), (429, 200))

    def test_forwarded_header_is_ignored_when_the_request_is_not_from_the_local_proxy(self):
        msg = [{'role': 'user', 'content': 'hi'}]
        with mock.patch('chatbot.views.urllib.request.urlopen', side_effect=lambda *a, **k: FakeUpstream(['ok'])):
            codes = [self.client.post(self.url, json.dumps({'messages': msg, 'page': '/'}), content_type='application/json',
                                      REMOTE_ADDR='198.51.100.7', headers={'X-Real-IP': f'10.0.0.{i}'}).status_code
                     for i in range(22)]
        self.assertEqual(codes[-2:], [429, 429])


class KnowledgeTests(TestCase):
    def test_prompt_contains_site_content_but_not_drafts(self):
        BlogPost.objects.create(title='Public post', slug='public-post', excerpt='e', body='b')
        BlogPost.objects.create(title='Hidden draft', slug='hidden-draft', excerpt='e', body='b', published=False)
        CaseStudy.objects.create(title='Big Win', slug='big-win', client='ACME', summary='s', challenge='c', solution='s')
        prompt = system_prompt('/classic/about/')
        for needle in ('Web Development', 'Desktop Application', 'Om Badhe', 'Public post', 'Big Win', '/world/', '/classic/about/'):
            self.assertIn(needle, prompt)
        self.assertNotIn('Hidden draft', prompt)
        self.assertIn('Never role-play', prompt)
        self.assertIn('Stay strictly on topic', prompt)
        routes = build_routes()
        self.assertIn('/classic/blog/public-post/', routes)
        self.assertNotIn('/classic/blog/hidden-draft/', routes)

    def test_pages_embed_the_widget_with_the_chosen_name(self):
        with override_settings(SARVAM_API_KEY='k'):
            for url, theme in (('/', 'site'), ('/classic/blog/', 'site'), ('/world/', 'meadow')):
                res = self.client.get(url)
                self.assertContains(res, 'id="pyai"')
                self.assertContains(res, f'data-theme="{theme}"')
                self.assertContains(res, 'Pyantic AI')
        with override_settings(SARVAM_API_KEY=''):
            self.assertNotContains(self.client.get('/'), 'id="pyai"')


@override_settings(SARVAM_API_KEY='test-key')
class ChatHistoryTests(TestCase):
    CID = '3f2b8c1e-5d0a-4b7e-9c11-0a1b2c3d4e5f'

    def setUp(self):
        cache.clear()
        self.url = reverse('chatbot:chat')

    def ask(self, text, cid=CID, chunks=('Hey! ', 'Happy to help. [[open:/classic/services/]]')):
        body = {'messages': [{'role': 'user', 'content': text}], 'page': '/classic/about/', 'conversation': cid}
        with mock.patch('chatbot.views.urllib.request.urlopen', return_value=FakeUpstream(chunks)):
            return events(self.client.post(self.url, json.dumps(body), content_type='application/json'))

    def test_question_and_reply_are_stored_without_the_open_tag(self):
        self.ask('what do you build?')
        conv = ChatConversation.objects.get(uid=self.CID)
        self.assertEqual(conv.first_page, '/classic/about/')
        user, bot = conv.messages.all()
        self.assertEqual((user.role, user.content), ('user', 'what do you build?'))
        self.assertEqual((bot.role, bot.content, bot.open_path), ('assistant', 'Hey! Happy to help.', '/classic/services/'))

    def test_follow_up_joins_the_same_conversation_and_retry_is_not_duplicated(self):
        self.ask('hi')
        body = {'messages': [{'role': 'user', 'content': 'pricing?'}], 'page': '/', 'conversation': self.CID}
        with mock.patch('chatbot.views.urllib.request.urlopen', side_effect=OSError('down')):
            failed = self.client.post(self.url, json.dumps(body), content_type='application/json')
        self.assertEqual(failed.status_code, 502)
        self.ask('pricing?')
        self.assertEqual(ChatConversation.objects.count(), 1)
        self.assertEqual(
            list(ChatMessage.objects.values_list('role', 'content')),
            [('user', 'hi'), ('assistant', 'Hey! Happy to help.'), ('user', 'pricing?'), ('assistant', 'Hey! Happy to help.')],
        )

    def test_invalid_or_missing_id_still_answers_but_saves_nothing(self):
        for cid in ('not-a-uuid', None, 12):
            evs = self.ask('hello', cid=cid)
            self.assertTrue(evs[-1].get('done'), cid)
        self.assertEqual(ChatConversation.objects.count(), 0)
        self.assertEqual(ChatMessage.objects.count(), 0)


class TagFilterTests(TestCase):
    def test_tags_split_across_chunks_are_removed(self):
        f = TagFilter()
        out = ''.join(f.feed(c) for c in ['Hi [', '[open:/wor', 'ld/]] there [1] ', '[[open:/unfin'])
        out += f.flush()
        self.assertEqual(out, 'Hi  there [1] ')
        self.assertEqual(f.tags, ['open:/world/'])
