import json
import logging
import re
import uuid
import urllib.error
import urllib.request

from django.conf import settings
from django.core.cache import cache
from django.db import DatabaseError
from django.http import JsonResponse, StreamingHttpResponse
from django.views.decorators.http import require_POST

from .knowledge import build_routes, system_prompt
from .models import ChatConversation, ChatMessage

SARVAM_URL = 'https://api.sarvam.ai/v1/chat/completions'
MAX_HISTORY = 12
MAX_CHARS = 1000
RATE_LIMIT = 20
RATE_WINDOW = 60
TAG = re.compile(r'^open:(\S+)$')
MAX_REPLY_CHARS = 4000

log = logging.getLogger(__name__)


def _conversation(raw_id, page):
    try:
        uid = uuid.UUID(str(raw_id))
    except (ValueError, TypeError, AttributeError):
        return None
    conv, _ = ChatConversation.objects.get_or_create(uid=uid, defaults={'first_page': page[:200]})
    return conv


def _remember(conv, role, content, open_path=''):
    """Store one message. Saving the history must never break the chat itself, so a database error is only logged."""
    if conv is None or not content.strip():
        return
    try:
        last = conv.messages.last()
        if last and (last.role, last.content) == (role, content):
            return  # the visitor pressed "Try again", so this message is already stored
        conv.messages.create(role=role, content=content, open_path=open_path)
        conv.save(update_fields=['updated_at'])
    except DatabaseError:
        log.exception('Could not save chat message')


class TagFilter:
    """Removes [[...]] tags from a token stream (even when split across chunks) and remembers them."""

    def __init__(self):
        self.buf = ''
        self.tags = []

    def feed(self, text):
        self.buf += text
        out = ''
        while True:
            start = self.buf.find('[[')
            if start == -1:
                keep = 1 if self.buf.endswith('[') else 0
                out += self.buf[:len(self.buf) - keep]
                self.buf = self.buf[len(self.buf) - keep:]
                return out
            out += self.buf[:start]
            end = self.buf.find(']]', start)
            if end == -1:
                self.buf = self.buf[start:]
                return out
            self.tags.append(self.buf[start + 2:end].strip())
            self.buf = self.buf[end + 2:]

    def flush(self):
        rest, self.buf = self.buf, ''
        return '' if rest.startswith('[[') else rest


def _client_ip(request):
    addr = request.META.get('REMOTE_ADDR', 'unknown')
    # Behind the local nginx every request comes from loopback; nginx puts the real visitor address in X-Real-IP.
    if addr in ('127.0.0.1', '::1'):
        return request.META.get('HTTP_X_REAL_IP') or addr
    return addr


def _rate_limited(request):
    key = f'chatbot:{_client_ip(request)}'
    if cache.add(key, 1, RATE_WINDOW):
        return False
    try:
        return cache.incr(key) > RATE_LIMIT
    except ValueError:
        return False


def _clean_messages(raw, routes):
    if not isinstance(raw, list):
        return []
    out = []
    for m in raw[-MAX_HISTORY:]:
        if not isinstance(m, dict) or m.get('role') not in ('user', 'assistant') or not isinstance(m.get('content'), str):
            continue
        text = m['content'].strip()[:MAX_CHARS]
        if m['role'] == 'assistant' and isinstance(m.get('open'), str) and m['open'] in routes:
            text += f"\n[[open:{m['open']}]]"
        if text:
            out.append({'role': m['role'], 'content': text})
    while out and out[0]['role'] != 'user':
        out.pop(0)
    return out


def _event(payload):
    return f'data: {json.dumps(payload)}\n\n'


TOPIC_PAGES = {
    '/classic/services/': {'service', 'services', 'our services', 'your services', 'what do you offer', 'what do you do'},
    '/classic/case-studies/': {'case study', 'case studies', 'work', 'your work', 'projects', 'portfolio'},
    '/classic/blog/': {'blog', 'blogs', 'blog posts', 'articles'},
    '/classic/about/': {'about', 'about us', 'about you', 'founder', 'developer'},
    '/classic/contact/': {'contact', 'contact us', 'contact page', 'get in touch'},
}


def _topic_page(text):
    """Safety net: a bare topic word such as "service" always opens its page, even if the model forgets the tag."""
    words = re.sub(r'[^\w\s]', '', text.lower()).split()
    phrase = ' '.join(words)
    return next((path for path, names in TOPIC_PAGES.items() if phrase in names), None)


def _stream(upstream, routes, fallback=None, conv=None):
    filt = TagFilter()
    shown = False
    reply = ''
    try:
        for raw in upstream:
            line = raw.decode('utf-8', 'ignore').strip()
            if not line.startswith('data:'):
                continue
            data = line[5:].strip()
            if data == '[DONE]':
                break
            try:
                delta = json.loads(data)['choices'][0]['delta'].get('content') or ''
            except (ValueError, KeyError, IndexError):
                continue
            visible = filt.feed(delta)
            if visible:
                shown = shown or bool(visible.strip())
                reply += visible
                yield _event({'t': visible})
        tail = filt.flush()
        if tail:
            shown = shown or bool(tail.strip())
            reply += tail
            yield _event({'t': tail})
        if not shown and not filt.tags and not fallback:
            yield _event({'error': 'The assistant did not answer. Please try again.'})
            return
        target = None
        for tag in filt.tags:
            m = TAG.match(tag)
            if m and m.group(1) in routes:
                target = {'path': m.group(1), 'label': routes[m.group(1)]}
                break
        if target is None and fallback in routes:
            target = {'path': fallback, 'label': routes[fallback]}
        _remember(conv, 'assistant', reply.strip()[:MAX_REPLY_CHARS], target['path'] if target else '')
        yield _event({'done': True, 'open': target})
    except OSError:
        yield _event({'error': 'The connection dropped. Please try again.'})
    finally:
        upstream.close()


@require_POST
def chat(request):
    if not settings.SARVAM_API_KEY:
        return JsonResponse({'error': f'{settings.CHATBOT_NAME} is not configured yet.'}, status=503)
    if _rate_limited(request):
        return JsonResponse({'error': 'You are sending messages very quickly. Please wait a moment.'}, status=429)
    try:
        body = json.loads(request.body or b'{}')
    except ValueError:
        return JsonResponse({'error': 'Invalid request.'}, status=400)
    routes = build_routes()
    messages = _clean_messages(body.get('messages'), routes)
    if not messages or messages[-1]['role'] != 'user':
        return JsonResponse({'error': 'Send a message first.'}, status=400)
    page = body.get('page') if isinstance(body.get('page'), str) else ''
    try:
        conv = _conversation(body.get('conversation'), page)
        _remember(conv, 'user', messages[-1]['content'])
    except DatabaseError:
        log.exception('Could not save chat message')
        conv = None

    payload = {
        'model': settings.SARVAM_MODEL,
        'messages': [{'role': 'system', 'content': system_prompt(page[:200])}, *messages],
        'temperature': 0.6,
        'max_tokens': 3000,
        'stream': True,
        'reasoning_effort': settings.SARVAM_REASONING_EFFORT or None,
    }
    req = urllib.request.Request(
        SARVAM_URL, data=json.dumps(payload).encode(), method='POST',
        headers={
            'Content-Type': 'application/json',
            'api-subscription-key': settings.SARVAM_API_KEY,
            'User-Agent': 'pynatic-site/1.0',
        },
    )
    try:
        upstream = urllib.request.urlopen(req, timeout=60)
    except urllib.error.HTTPError as exc:
        busy = exc.code == 429
        status = 429 if busy else 502
        msg = 'The assistant is busy right now. Please try again in a moment.' if busy else 'The assistant is unavailable right now.'
        return JsonResponse({'error': msg}, status=status)
    except OSError:
        return JsonResponse({'error': 'The assistant is unavailable right now.'}, status=502)

    res = StreamingHttpResponse(_stream(upstream, routes, _topic_page(messages[-1]['content']), conv), content_type='text/event-stream')
    res['Cache-Control'] = 'no-cache'
    res['X-Accel-Buffering'] = 'no'
    return res
