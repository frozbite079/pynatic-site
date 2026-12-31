import datetime

from django.core.exceptions import ValidationError
from django.db import models
from django.urls import reverse


class Service(models.Model):
    """A landmark in the 3D meadow; one per offered discipline."""

    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=80)
    tagline = models.CharField(max_length=160)
    description = models.TextField()
    technologies = models.CharField(max_length=240, help_text='Comma separated list')
    accent = models.CharField(max_length=7, default='#ffd36e', help_text='Hex colour used for the landmark glow')
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return self.title

    def as_dict(self):
        return {
            'slug': self.slug,
            'title': self.title,
            'tagline': self.tagline,
            'description': self.description,
            'technologies': [t.strip() for t in self.technologies.split(',') if t.strip()],
            'accent': self.accent,
        }


class ContactMessage(models.Model):
    name = models.CharField(max_length=80)
    email = models.EmailField()
    mobile = models.CharField('mobile no', max_length=20, blank=True)
    interest = models.CharField(max_length=80, blank=True)
    message = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.name} <{self.email}>'


MAX_IMAGE_MB = 5
KIND_CHOICES = [('web', 'Web'), ('ai', 'AI'), ('desktop', 'Desktop'), ('mobile', 'Mobile')]
IMAGE_HELP = f'JPG, PNG, WebP or GIF, up to {MAX_IMAGE_MB} MB.'


def validate_image_size(image):
    if image.size > MAX_IMAGE_MB * 1024 * 1024:
        raise ValidationError(f'Images can be at most {MAX_IMAGE_MB} MB (this one is {image.size / 1048576:.1f} MB).')


def current_year():
    return str(datetime.date.today().year)


def image_field(upload_to, **kwargs):
    return models.ImageField(upload_to=upload_to, validators=[validate_image_size], help_text=IMAGE_HELP, **kwargs)


class BlogPost(models.Model):
    title = models.CharField(max_length=140)
    slug = models.SlugField(unique=True, help_text='Used in the web address. Filled in from the title.')
    tag = models.CharField(max_length=30, blank=True, help_text='A short category such as Web, AI or Product.')
    excerpt = models.CharField(max_length=240, help_text='One or two sentences shown on the blog list and in search results.')
    body = models.TextField(help_text='Separate paragraphs with a blank line. Start a line with "## " to make a heading.')
    cover_image = image_field('blog/covers/', blank=True)
    published = models.BooleanField(default=True, help_text='Untick to keep it as a draft that only staff can preview.')
    published_on = models.DateField(default=datetime.date.today)

    class Meta:
        ordering = ['-published_on', '-id']

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        return reverse('world:classic_post', args=[self.slug])

    @property
    def read_minutes(self):
        return max(1, round(len(self.body.split()) / 200))

    def blocks(self):
        out = []
        for chunk in self.body.replace('\r\n', '\n').split('\n\n'):
            text = chunk.strip()
            if not text:
                continue
            if text.startswith('## '):
                out.append({'kind': 'h', 'text': text[3:].strip()})
            else:
                out.append({'kind': 'p', 'text': ' '.join(text.split('\n'))})
        return out

    def as_dict(self):
        return {
            'slug': self.slug, 'tag': self.tag, 'date': self.published_on, 'read': self.read_minutes,
            'title': self.title, 'excerpt': self.excerpt, 'blocks': self.blocks(), 'published': self.published,
            'cover': self.cover_image.url if self.cover_image else '',
            'images': [{'url': i.image.url, 'caption': i.caption} for i in self.images.all()],
        }


class PostImage(models.Model):
    post = models.ForeignKey(BlogPost, on_delete=models.CASCADE, related_name='images')
    image = image_field('blog/gallery/')
    caption = models.CharField(max_length=160, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return self.caption or self.image.name


class CaseStudy(models.Model):
    title = models.CharField(max_length=100)
    slug = models.SlugField(unique=True, help_text='Used in the web address. Filled in from the title.')
    kind = models.CharField(max_length=10, choices=KIND_CHOICES, default='web', help_text='Picks the icon on the card.')
    client = models.CharField(max_length=100)
    year = models.CharField(max_length=4, default=current_year)
    accent = models.CharField(max_length=7, default='#2f9e6b', help_text='Hex colour used for the card and headings.')
    summary = models.CharField(max_length=240, help_text='One or two sentences shown on the case study cards.')
    challenge = models.TextField(help_text='What problem did the client have?')
    solution = models.TextField(help_text='What did you build?')
    results = models.TextField(
        blank=True, help_text='One result per line as "value | label", for example "9 days | to first paid order".',
    )
    stack = models.CharField(max_length=200, blank=True, help_text='Comma separated list, for example Django, React, PostgreSQL.')
    cover_image = image_field('cases/covers/', blank=True)
    published = models.BooleanField(default=True, help_text='Untick to keep it as a draft that only staff can preview.')
    order = models.PositiveSmallIntegerField(default=0, help_text='Lower numbers appear first.')

    class Meta:
        ordering = ['order', '-year', '-id']
        verbose_name_plural = 'case studies'

    def __str__(self):
        return self.title

    def get_absolute_url(self):
        return reverse('world:classic_case', args=[self.slug])

    def result_pairs(self):
        pairs = []
        for line in self.results.splitlines():
            if not line.strip():
                continue
            value, _, label = line.partition('|')
            pairs.append((value.strip(), label.strip()))
        return pairs

    def as_dict(self):
        return {
            'slug': self.slug, 'kind': self.kind, 'icon': self.kind, 'accent': self.accent, 'year': self.year,
            'title': self.title, 'client': self.client, 'summary': self.summary, 'challenge': self.challenge,
            'solution': self.solution, 'results': self.result_pairs(), 'published': self.published,
            'stack': [t.strip() for t in self.stack.split(',') if t.strip()],
            'cover': self.cover_image.url if self.cover_image else '',
            'images': [{'url': i.image.url, 'caption': i.caption} for i in self.images.all()],
        }


class CaseImage(models.Model):
    case = models.ForeignKey(CaseStudy, on_delete=models.CASCADE, related_name='images')
    image = image_field('cases/gallery/')
    caption = models.CharField(max_length=160, blank=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return self.caption or self.image.name
