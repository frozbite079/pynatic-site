import re

from django import forms

from .models import ContactMessage

MOBILE_CHARS = re.compile(r'^\+?[\d\s().-]+$')


class ContactForm(forms.ModelForm):
    class Meta:
        model = ContactMessage
        fields = ['name', 'email', 'mobile', 'interest', 'message']

    def clean_mobile(self):
        mobile = ' '.join(self.cleaned_data.get('mobile', '').split())
        if not mobile:
            return ''
        digits = re.sub(r'\D', '', mobile)
        if not MOBILE_CHARS.match(mobile) or not 7 <= len(digits) <= 15:
            raise forms.ValidationError('Enter a valid mobile number, e.g. +91 98765 43210.')
        return mobile
