import json
import logging
import urllib.error
import urllib.request

from django.conf import settings
from django.core.mail import EmailMessage

log = logging.getLogger(__name__)


def _one_line(text):
    return ' '.join(str(text).split())


def _subject(contact):
    subject = f'New enquiry from {_one_line(contact.name)}'
    if contact.interest:
        subject += f' - {_one_line(contact.interest)}'
    return subject[:200]


def _send_smtp(contact):
    body = (
        f'Name: {contact.name}\n'
        f'Email: {contact.email}\n'
        f'Interested in: {contact.interest or "-"}\n\n'
        f'{contact.message}\n'
    )
    EmailMessage(
        subject=_subject(contact), body=body, from_email=settings.DEFAULT_FROM_EMAIL,
        to=[settings.CONTACT_EMAIL], reply_to=[contact.email],
    ).send()


def _send_relay(contact):
    payload = {
        'name': contact.name,
        'email': contact.email,
        'interest': contact.interest or '-',
        'message': contact.message,
        '_subject': _subject(contact),
        '_template': 'table',
        '_captcha': 'false',
    }
    req = urllib.request.Request(
        settings.CONTACT_RELAY_URL, data=json.dumps(payload).encode(), method='POST',
        headers={
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Origin': settings.SITE_URL,
            'Referer': settings.SITE_URL + '/',
            'User-Agent': 'pynatic-site/1.0',
        },
    )
    with urllib.request.urlopen(req, timeout=10) as res:
        data = json.loads(res.read() or b'{}')
    if str(data.get('success')).lower() != 'true':
        raise RuntimeError(f'relay refused the message: {data}')


def send_contact_email(contact):
    """Deliver a saved ContactMessage to the studio inbox. It is already stored, so a delivery failure is only logged."""
    try:
        if settings.SMTP_PASSWORD:
            _send_smtp(contact)
        elif settings.CONTACT_RELAY_URL:
            _send_relay(contact)
        else:
            return False
    except (OSError, ValueError, RuntimeError, urllib.error.URLError):
        log.exception('Could not deliver contact message #%s to %s', contact.pk, settings.CONTACT_EMAIL)
        return False
    return True
