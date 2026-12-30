import re

from django import forms
from django.contrib.auth.forms import AuthenticationForm
from django.forms import inlineformset_factory
from django.utils.text import slugify

from world.models import BlogPost, CaseImage, CaseStudy, PostImage

HEX_COLOUR = re.compile(r'^#[0-9a-fA-F]{6}$')


def style_widgets(form):
    for field in form.fields.values():
        widget = field.widget
        if isinstance(widget, forms.CheckboxInput):
            widget.attrs.setdefault('class', 'check')
        elif isinstance(widget, forms.FileInput):
            widget.attrs.setdefault('class', 'file')
        else:
            widget.attrs.setdefault('class', 'input')


class StyledForm(forms.ModelForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        style_widgets(self)


class StaffLoginForm(AuthenticationForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        style_widgets(self)
        self.fields['username'].widget.attrs.update({'autofocus': True, 'placeholder': 'Username'})
        self.fields['password'].widget.attrs['placeholder'] = 'Password'

    def confirm_login_allowed(self, user):
        super().confirm_login_allowed(user)
        if not user.is_staff:
            raise forms.ValidationError('This account does not have access to the dashboard.', code='no_access')


class SluggedMixin:
    """Fills the web address from the title when it is left empty, and keeps it unique."""

    def clean_slug(self):
        slug = slugify(self.cleaned_data.get('slug') or '')
        if slug and self._others().filter(slug=slug).exists():
            raise forms.ValidationError('Another item already uses this address. Pick a different one.')
        return slug

    def clean(self):
        data = super().clean()
        if not data.get('slug') and 'slug' not in self.errors:
            base = slugify(data.get('title') or '')[:50] or 'item'
            slug, n = base, 2
            while self._others().filter(slug=slug).exists():
                slug = f'{base[:44]}-{n}'
                n += 1
            data['slug'] = slug
        return data

    def _others(self):
        return self._meta.model.objects.exclude(pk=self.instance.pk)


class CoverMixin:
    def save(self, commit=True):
        obj = super().save(commit=False)
        if self.cleaned_data.get('remove_cover') and 'cover_image' not in self.files:
            obj.cover_image = ''
        if commit:
            obj.save()
        return obj


class BlogPostForm(CoverMixin, SluggedMixin, StyledForm):
    slug = forms.SlugField(required=False, max_length=50, help_text='The web address. Leave empty to fill it in from the title.')
    remove_cover = forms.BooleanField(required=False, label='Remove the current cover image')

    class Meta:
        model = BlogPost
        fields = ['title', 'slug', 'tag', 'excerpt', 'body', 'cover_image', 'published', 'published_on']
        widgets = {
            'cover_image': forms.FileInput(attrs={'accept': 'image/*'}),
            'published_on': forms.DateInput(attrs={'type': 'date'}, format='%Y-%m-%d'),
            'excerpt': forms.Textarea(attrs={'rows': 2}),
            'body': forms.Textarea(attrs={'rows': 18}),
        }


class CaseStudyForm(CoverMixin, SluggedMixin, StyledForm):
    slug = forms.SlugField(required=False, max_length=50, help_text='The web address. Leave empty to fill it in from the title.')
    remove_cover = forms.BooleanField(required=False, label='Remove the current cover image')

    class Meta:
        model = CaseStudy
        fields = [
            'title', 'slug', 'client', 'kind', 'year', 'accent', 'summary', 'challenge', 'solution', 'results', 'stack',
            'cover_image', 'published', 'order',
        ]
        widgets = {
            'cover_image': forms.FileInput(attrs={'accept': 'image/*'}),
            'accent': forms.TextInput(attrs={'type': 'color'}),
            'summary': forms.Textarea(attrs={'rows': 2}),
            'challenge': forms.Textarea(attrs={'rows': 4}),
            'solution': forms.Textarea(attrs={'rows': 5}),
            'results': forms.Textarea(attrs={'rows': 4, 'placeholder': '9 days | to first paid order'}),
        }

    def clean_accent(self):
        value = self.cleaned_data['accent']
        if not HEX_COLOUR.match(value):
            raise forms.ValidationError('Use a hex colour such as #2f9e6b.')
        return value


class ImageForm(forms.ModelForm):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        style_widgets(self)
        self.fields['image'].widget = forms.FileInput(attrs={'accept': 'image/*', 'class': 'file'})
        self.fields['order'].required = False
        self.fields['order'].widget.attrs['title'] = 'Lower numbers appear first'


def _image_formset(parent, child):
    return inlineformset_factory(
        parent, child, form=ImageForm, fields=['image', 'caption', 'order'], extra=1, can_delete=True,
    )


PostImageFormSet = _image_formset(BlogPost, PostImage)
CaseImageFormSet = _image_formset(CaseStudy, CaseImage)
