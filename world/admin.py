from django import forms
from django.contrib import admin
from django.utils.html import format_html

from .models import BlogPost, CaseImage, CaseStudy, ContactMessage, PostImage, Service


def thumbnail(image, size=56):
    if not image:
        return '—'
    return format_html(
        '<img src="{}" alt="" style="width:{}px;height:{}px;object-fit:cover;border-radius:8px;vertical-align:middle">',
        image.url, size, size,
    )


class ImageInlineMixin:
    extra = 1
    fields = ('image', 'preview', 'caption', 'order')
    readonly_fields = ('preview',)

    @admin.display(description='Preview')
    def preview(self, obj):
        return thumbnail(obj.image, 80) if obj.pk else 'Save to see a preview'


class PostImageInline(ImageInlineMixin, admin.TabularInline):
    model = PostImage
    verbose_name_plural = 'Extra images (shown under the article)'


class CaseImageInline(ImageInlineMixin, admin.TabularInline):
    model = CaseImage
    verbose_name_plural = 'Gallery images (screenshots shown on the case study page)'


class PublishActionsMixin:
    actions = ['publish', 'unpublish']

    @admin.action(description='Publish selected')
    def publish(self, request, queryset):
        self.message_user(request, f'Published {queryset.update(published=True)} item(s).')

    @admin.action(description='Move selected back to draft')
    def unpublish(self, request, queryset):
        self.message_user(request, f'Moved {queryset.update(published=False)} item(s) to draft.')


@admin.register(BlogPost)
class BlogPostAdmin(PublishActionsMixin, admin.ModelAdmin):
    list_display = ('cover', 'title', 'tag', 'published_on', 'published')
    list_display_links = ('cover', 'title')
    list_filter = ('published', 'tag')
    list_editable = ('published',)
    search_fields = ('title', 'excerpt', 'body', 'tag')
    date_hierarchy = 'published_on'
    prepopulated_fields = {'slug': ('title',)}
    readonly_fields = ('cover_preview',)
    inlines = [PostImageInline]
    fieldsets = (
        (None, {'fields': ('title', 'slug', 'tag', 'excerpt')}),
        ('Article', {'fields': ('body',)}),
        ('Cover image', {'fields': ('cover_image', 'cover_preview')}),
        ('Publishing', {'fields': ('published', 'published_on')}),
    )
    save_on_top = True
    view_on_site = True

    @admin.display(description='Cover')
    def cover(self, obj):
        return thumbnail(obj.cover_image)

    @admin.display(description='Current cover')
    def cover_preview(self, obj):
        return thumbnail(obj.cover_image, 160)


class CaseStudyForm(forms.ModelForm):
    class Meta:
        model = CaseStudy
        fields = '__all__'
        widgets = {'accent': forms.TextInput(attrs={'type': 'color', 'style': 'width:60px;height:34px;padding:2px'})}


@admin.register(CaseStudy)
class CaseStudyAdmin(PublishActionsMixin, admin.ModelAdmin):
    form = CaseStudyForm
    list_display = ('cover', 'title', 'client', 'kind', 'year', 'order', 'published')
    list_display_links = ('cover', 'title')
    list_filter = ('published', 'kind')
    list_editable = ('order', 'published')
    search_fields = ('title', 'client', 'summary')
    prepopulated_fields = {'slug': ('title',)}
    readonly_fields = ('cover_preview',)
    inlines = [CaseImageInline]
    fieldsets = (
        (None, {'fields': ('title', 'slug', 'client', 'kind', 'year', 'accent', 'summary')}),
        ('The story', {'fields': ('challenge', 'solution', 'results', 'stack')}),
        ('Cover image', {'fields': ('cover_image', 'cover_preview')}),
        ('Publishing', {'fields': ('published', 'order')}),
    )
    save_on_top = True
    view_on_site = True

    @admin.display(description='Cover')
    def cover(self, obj):
        return thumbnail(obj.cover_image)

    @admin.display(description='Current cover')
    def cover_preview(self, obj):
        return thumbnail(obj.cover_image, 160)


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ('title', 'slug', 'order')
    prepopulated_fields = {'slug': ('title',)}


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'interest', 'created_at')
    readonly_fields = ('created_at',)
