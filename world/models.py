from django.db import models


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
    interest = models.CharField(max_length=80, blank=True)
    message = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.name} <{self.email}>'
