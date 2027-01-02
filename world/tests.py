import datetime
import json
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings
from django.urls import reverse

from django.contrib.auth import get_user_model

from .models import BlogPost, CaseStudy, ContactMessage


@override_settings(CONTACT_RELAY_URL='', SMTP_PASSWORD='')
class WorldTests(TestCase):
    def test_index_renders_seeded_services_from_database(self):
        res = self.client.get(reverse('world:index'))
        self.assertEqual(res.status_code, 200)
        for title in ('Web Development', 'AI Development', 'Desktop Application', 'Mobile App Development'):
            self.assertContains(res, title)
        self.assertContains(res, 'three.module.js')

    def test_3d_page_has_blog_stop_with_posts(self):
        BlogPost.objects.create(title='Ship small', slug='ship-small', excerpt='e', body='b')
        res = self.client.get(reverse('world:index'))
        self.assertContains(res, 'id="blog"')
        self.assertContains(res, 'data-q="blog"')
        self.assertContains(res, reverse('world:classic_post', args=['ship-small']))
        self.assertContains(res, 'id="contact" data-stop="6"')
        self.assertContains(res, 'id="desktop" data-stop="3"')
        self.assertContains(res, 'data-q="desktop"')

    def test_developer_profile_on_classic_and_3d_pages(self):
        for name in ('world:classic_about', 'world:classic'):
            res = self.client.get(reverse(name))
            self.assertContains(res, 'Om Badhe')
            self.assertContains(res, 'linkedin.com/in/om-badhe-25123b2b7')
            self.assertContains(res, 'href="https://huggingface.co/frozbite"')
            self.assertContains(res, 'Diploma in Computer Science')
        res = self.client.get(reverse('world:index'))
        self.assertContains(res, 'id="founder-data"')
        self.assertContains(res, 'Do you know Om Badhe?')
        self.assertContains(res, 'https://huggingface.co/frozbite')

    def test_3d_page_has_quest_panel(self):
        res = self.client.get(reverse('world:index'))
        for marker in ('id="quest"', 'id="quest-list"', 'data-q="leaves"', 'id="quest-reset"', 'id="music-btn"'):
            self.assertContains(res, marker)

    def test_contact_saves_valid_message(self):
        res = self.client.post(reverse('world:contact'), {
            'name': 'Ada', 'email': 'ada@example.com', 'interest': 'Web Development', 'message': 'Hi!',
        })
        self.assertEqual(res.json(), {'ok': True})
        self.assertEqual(ContactMessage.objects.get().email, 'ada@example.com')

    def test_contact_rejects_bad_email(self):
        res = self.client.post(reverse('world:contact'), {'name': 'Ada', 'email': 'nope', 'message': 'Hi'})
        self.assertEqual(res.status_code, 400)
        self.assertIn('email', res.json()['errors'])
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_contact_requires_post(self):
        self.assertEqual(self.client.get(reverse('world:contact')).status_code, 405)


@override_settings(CONTACT_RELAY_URL='', SMTP_PASSWORD='')
class ClassicSiteTests(TestCase):
    def test_pages_render_with_brand_and_database_services(self):
        for name in ('classic', 'classic_services', 'classic_about', 'classic_contact'):
            res = self.client.get(reverse(f'world:{name}'))
            self.assertEqual(res.status_code, 200, name)
            self.assertContains(res, 'Pynatic')
        self.assertContains(self.client.get(reverse('world:classic')), 'AI Development')

    def test_public_pages_answer_head_requests_for_uptime_monitors(self):
        for name in ('classic', 'index', 'classic_services', 'classic_about', 'classic_cases', 'classic_blog'):
            self.assertEqual(self.client.head(reverse(f'world:{name}')).status_code, 200, name)
        self.assertEqual(self.client.post(reverse('world:classic')).status_code, 405)

    def test_classic_site_is_the_landing_page(self):
        self.assertContains(self.client.get('/'), 'Digital products')
        self.assertEqual(reverse('world:index'), '/world/')
        self.assertContains(self.client.get('/world/'), 'id="explore-btn"')
        res = self.client.get('/classic/?from=3d')
        self.assertRedirects(res, '/?from=3d')

    def test_header_menu_lists_all_sections(self):
        res = self.client.get(reverse('world:classic'))
        for label, name in (('Home', 'classic'), ('Services', 'classic_services'), ('About', 'classic_about'),
                            ('Case Study', 'classic_cases'), ('Blogs', 'classic_blog')):
            self.assertContains(res, f'href="{reverse("world:" + name)}"')
            self.assertContains(res, f'>{label}</a>')

    def test_case_studies_and_blog_pages(self):
        CaseStudy.objects.create(title='ClausePilot', slug='clause-pilot', client='c', summary='s', challenge='c', solution='s')
        BlogPost.objects.create(title='Ship small, ship often', slug='ship-small', excerpt='e', body='b',
                                published_on=datetime.date(2026, 11, 18))
        self.assertContains(self.client.get(reverse('world:classic_cases')), 'ClausePilot')
        self.assertContains(self.client.get(reverse('world:classic_case', args=['clause-pilot'])), 'The challenge')
        self.assertContains(self.client.get(reverse('world:classic_blog')), 'Ship small, ship often')
        res = self.client.get(reverse('world:classic_post', args=['ship-small']))
        self.assertContains(res, 'November 18, 2026')
        self.assertEqual(self.client.get('/classic/case-studies/nope/').status_code, 404)
        self.assertEqual(self.client.get('/classic/blog/nope/').status_code, 404)

    def test_site_renders_with_no_posts_or_case_studies(self):
        self.assertEqual(BlogPost.objects.count(), 0)
        self.assertEqual(CaseStudy.objects.count(), 0)
        for name in ('world:index', 'world:classic', 'world:classic_blog', 'world:classic_cases', 'world:classic_about'):
            self.assertEqual(self.client.get(reverse(name)).status_code, 200, name)

    def test_service_detail_and_404(self):
        res = self.client.get(reverse('world:classic_service', args=['ai']))
        self.assertContains(res, 'AI Development')
        self.assertContains(res, 'PyTorch')
        self.assertEqual(self.client.get('/classic/services/nope/').status_code, 404)

    def test_contact_form_post_saves_and_redirects(self):
        res = self.client.post(reverse('world:classic_contact'), {
            'name': 'Ada', 'email': 'ada@example.com', 'interest': 'Web Development', 'message': 'Hello',
        })
        self.assertRedirects(res, reverse('world:classic_contact') + '?sent=1')
        self.assertEqual(ContactMessage.objects.get().name, 'Ada')
        self.assertContains(self.client.get(reverse('world:classic_contact') + '?sent=1'), 'Thanks!')

    def test_contact_form_shows_errors_without_saving(self):
        res = self.client.post(reverse('world:classic_contact'), {'name': '', 'email': 'bad', 'message': ''})
        self.assertEqual(res.status_code, 400)
        self.assertContains(res, 'Enter a valid email address.', status_code=400)
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_3d_site_links_to_classic_and_has_explore_controls(self):
        res = self.client.get(reverse('world:index'))
        self.assertContains(res, reverse('world:classic'))
        self.assertContains(res, 'id="explore-btn"')


class DesktopServiceTests(TestCase):
    def test_desktop_service_on_classic_site(self):
        res = self.client.get(reverse('world:classic_service', args=['desktop']))
        self.assertEqual(res.status_code, 200)
        self.assertContains(res, 'Desktop Application')
        self.assertContains(res, 'Windows, macOS and Linux')
        self.assertContains(self.client.get(reverse('world:classic_services')), 'Desktop Application')


class ContentTests(TestCase):
    def setUp(self):
        self.staff = get_user_model().objects.create_user('boss', 'boss@example.com', 'pw-for-tests-123', is_staff=True)
        self.client.force_login(self.staff)

    def test_drafts_are_hidden_from_visitors_but_previewable_by_staff(self):
        BlogPost.objects.create(title='Secret', slug='secret', excerpt='e', body='b', published=False)
        CaseStudy.objects.create(title='Hush', slug='hush', client='c', summary='s', challenge='c', solution='s', published=False)
        url_post = reverse('world:classic_post', args=['secret'])
        url_case = reverse('world:classic_case', args=['hush'])
        self.assertContains(self.client.get(url_post), 'Draft preview')
        self.assertEqual(self.client.get(url_case).status_code, 200)
        self.client.logout()
        self.assertEqual(self.client.get(url_post).status_code, 404)
        self.assertEqual(self.client.get(url_case).status_code, 404)
        self.assertNotContains(self.client.get(reverse('world:classic_blog')), 'Secret')

    def test_case_results_and_about_me(self):
        case = CaseStudy.objects.create(title='T', slug='t', client='c', summary='s', challenge='c', solution='s',
                                        results='4.8 | store rating')
        self.assertEqual(case.result_pairs()[0], ('4.8', 'store rating'))
        res = self.client.get(reverse('world:classic_about'))
        self.assertContains(res, "Hi, I'm Om Badhe")
        self.assertContains(res, 'My path')
        self.assertContains(res, 'M.Tech')


class FakeRelayResponse:
    def __init__(self, body):
        self.body = body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def read(self):
        return json.dumps(self.body).encode()


FORM = {'name': 'Ada', 'email': 'ada@example.com', 'interest': 'Web Development', 'message': 'Build me a site'}


@override_settings(CONTACT_RELAY_URL='https://relay.test/ajax/pynatic079@gmail.com', SMTP_PASSWORD='')
class ContactDeliveryTests(TestCase):
    def test_relay_gets_the_visitors_email_and_message_from_both_forms(self):
        with mock.patch('world.notify.urllib.request.urlopen', return_value=FakeRelayResponse({'success': 'true'})) as urlopen:
            self.client.post(reverse('world:classic_contact'), {**FORM, 'name': 'Ada\nBcc: x'})
            self.client.post(reverse('world:contact'), FORM)
        self.assertEqual(urlopen.call_count, 2)
        req = urlopen.call_args_list[0][0][0]
        self.assertEqual(req.full_url, 'https://relay.test/ajax/pynatic079@gmail.com')
        sent = json.loads(req.data)
        self.assertEqual(sent['email'], 'ada@example.com')
        self.assertEqual(sent['message'], 'Build me a site')
        self.assertEqual(sent['_subject'], 'New enquiry from Ada Bcc: x - Web Development')
        self.assertEqual(ContactMessage.objects.count(), 2)

    def test_message_is_kept_and_visitor_sees_success_when_delivery_fails(self):
        with mock.patch('world.notify.urllib.request.urlopen', side_effect=OSError('offline')), self.assertLogs('world.notify', 'ERROR'):
            res = self.client.post(reverse('world:contact'), FORM)
        self.assertEqual(res.json(), {'ok': True})
        self.assertEqual(ContactMessage.objects.get().email, 'ada@example.com')

    def test_relay_refusal_is_logged_not_shown(self):
        with mock.patch('world.notify.urllib.request.urlopen', return_value=FakeRelayResponse({'success': 'false', 'message': 'activate'})), \
                self.assertLogs('world.notify', 'ERROR'):
            res = self.client.post(reverse('world:classic_contact'), FORM)
        self.assertRedirects(res, reverse('world:classic_contact') + '?sent=1')

    def test_invalid_form_sends_nothing(self):
        with mock.patch('world.notify.urllib.request.urlopen') as urlopen:
            self.client.post(reverse('world:contact'), {'name': 'Ada', 'email': 'nope', 'message': 'Hi'})
        urlopen.assert_not_called()

    @override_settings(SMTP_PASSWORD='app-password', SMTP_USER='pynatic079@gmail.com')
    def test_yagmail_is_used_instead_of_the_relay_when_a_password_is_set(self):
        with mock.patch('world.notify.urllib.request.urlopen') as urlopen, mock.patch('world.notify.yagmail.SMTP') as smtp:
            self.client.post(reverse('world:contact'), FORM)
        urlopen.assert_not_called()
        smtp.assert_called_once_with('pynatic079@gmail.com', 'app-password')
        kwargs = smtp.return_value.__enter__.return_value.send.call_args.kwargs
        self.assertEqual(kwargs['to'], 'pynatic079@gmail.com')
        self.assertEqual(kwargs['headers'], {'Reply-To': 'ada@example.com'})
        self.assertIn('Build me a site', kwargs['contents'])

    @override_settings(SMTP_PASSWORD='app-password')
    def test_smtp_failure_is_logged_and_the_message_is_still_saved(self):
        with mock.patch('world.notify.yagmail.SMTP', side_effect=OSError('Network is unreachable')), \
                self.assertLogs('world.notify', 'ERROR'):
            res = self.client.post(reverse('world:classic_contact'), FORM)
        self.assertRedirects(res, reverse('world:classic_contact') + '?sent=1')
        self.assertEqual(ContactMessage.objects.count(), 1)


@override_settings(CONTACT_RELAY_URL='', SMTP_PASSWORD='')
class MobileNumberTests(TestCase):
    FORM = {'name': 'Ada', 'email': 'ada@example.com', 'interest': 'Web Development', 'message': 'Hi'}

    def test_classic_form_shows_a_mobile_field_and_saves_it(self):
        self.assertContains(self.client.get(reverse('world:classic_contact')), 'name="mobile"')
        self.assertContains(self.client.get(reverse('world:index')), 'name="mobile"')
        self.client.post(reverse('world:classic_contact'), {**self.FORM, 'mobile': '  +91   98765 43210 '})
        self.assertEqual(ContactMessage.objects.get().mobile, '+91 98765 43210')

    def test_mobile_is_optional(self):
        res = self.client.post(reverse('world:contact'), self.FORM)
        self.assertEqual(res.json(), {'ok': True})
        self.assertEqual(ContactMessage.objects.get().mobile, '')

    def test_bad_mobile_numbers_are_rejected(self):
        for bad in ('abc123456', '12345', '1' * 16):
            res = self.client.post(reverse('world:contact'), {**self.FORM, 'mobile': bad})
            self.assertEqual(res.status_code, 400, bad)
            self.assertIn('mobile', res.json()['errors'])
        self.assertEqual(ContactMessage.objects.count(), 0)

    @override_settings(SMTP_PASSWORD='app-password', SMTP_USER='pynatic079@gmail.com')
    def test_mobile_is_in_the_email(self):
        with mock.patch('world.notify.yagmail.SMTP') as smtp:
            self.client.post(reverse('world:contact'), {**self.FORM, 'mobile': '+91 98765 43210'})
        contents = smtp.return_value.__enter__.return_value.send.call_args.kwargs['contents']
        self.assertIn('Mobile no: +91 98765 43210', contents)
