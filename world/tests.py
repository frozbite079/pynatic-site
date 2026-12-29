from django.test import TestCase
from django.urls import reverse

import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings

from .models import BlogPost, CaseStudy, ContactMessage


class WorldTests(TestCase):
    def test_index_renders_seeded_services_from_database(self):
        res = self.client.get(reverse('world:index'))
        self.assertEqual(res.status_code, 200)
        for title in ('Web Development', 'AI Development', 'Desktop Application', 'Mobile App Development'):
            self.assertContains(res, title)
        self.assertContains(res, 'three.module.js')

    def test_3d_page_has_blog_stop_with_posts(self):
        res = self.client.get(reverse('world:index'))
        self.assertContains(res, 'id="blog"')
        self.assertContains(res, 'data-q="blog"')
        self.assertContains(res, reverse('world:classic_post', args=['ship-small-ship-often']))
        self.assertContains(res, 'id="contact" data-stop="6"')
        self.assertContains(res, 'id="desktop" data-stop="3"')
        self.assertContains(res, 'data-q="desktop"')

    def test_developer_profile_on_classic_and_3d_pages(self):
        for name in ('world:classic_about', 'world:classic'):
            res = self.client.get(reverse(name))
            self.assertContains(res, 'Om Badhe')
            self.assertContains(res, 'linkedin.com/in/om-badhe-25123b2b7')
            self.assertContains(res, 'Diploma in Computer Science')
        res = self.client.get(reverse('world:index'))
        self.assertContains(res, 'id="founder-data"')
        self.assertContains(res, 'Do you know Om Badhe?')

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


class ClassicSiteTests(TestCase):
    def test_pages_render_with_brand_and_database_services(self):
        for name in ('classic', 'classic_services', 'classic_about', 'classic_contact'):
            res = self.client.get(reverse(f'world:{name}'))
            self.assertEqual(res.status_code, 200, name)
            self.assertContains(res, 'Pynatic')
        self.assertContains(self.client.get(reverse('world:classic')), 'AI Development')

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
        self.assertContains(self.client.get(reverse('world:classic_cases')), 'ClausePilot')
        self.assertContains(self.client.get(reverse('world:classic_case', args=['clause-pilot'])), 'The challenge')
        self.assertContains(self.client.get(reverse('world:classic_blog')), 'Ship small, ship often')
        res = self.client.get(reverse('world:classic_post', args=['ship-small-ship-often']))
        self.assertContains(res, 'November 18, 2026')
        self.assertEqual(self.client.get('/classic/case-studies/nope/').status_code, 404)
        self.assertEqual(self.client.get('/classic/blog/nope/').status_code, 404)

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


TEST_MEDIA = tempfile.mkdtemp()


def png_bytes():
    import io

    from PIL import Image
    buf = io.BytesIO()
    Image.new('RGB', (20, 12), '#2f9e6b').save(buf, 'PNG')
    return buf.getvalue()


@override_settings(MEDIA_ROOT=TEST_MEDIA)
class AdminContentTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEST_MEDIA, ignore_errors=True)

    def setUp(self):
        self.admin = get_user_model().objects.create_superuser('boss', 'boss@example.com', 'pw-for-tests-123')
        self.client.force_login(self.admin)

    def test_starter_posts_and_cases_are_seeded(self):
        self.assertEqual(BlogPost.objects.count(), 4)
        self.assertEqual(CaseStudy.objects.count(), 3)

    def test_admin_uploads_blog_post_with_cover_and_it_appears_on_the_site(self):
        res = self.client.post('/admin/world/blogpost/add/', {
            'title': 'Hello admin', 'slug': 'hello-admin', 'tag': 'News', 'excerpt': 'Posted from the admin.',
            'body': 'First paragraph.\n\n## A heading\n\nSecond paragraph.', 'published': 'on',
            'published_on': '2026-12-01',
            'cover_image': SimpleUploadedFile('cover.png', png_bytes(), content_type='image/png'),
            'images-TOTAL_FORMS': '0', 'images-INITIAL_FORMS': '0', 'images-MIN_NUM_FORMS': '0', 'images-MAX_NUM_FORMS': '1000',
        })
        self.assertEqual(res.status_code, 302, getattr(res, 'context', None) and res.context['adminform'].form.errors)
        post = BlogPost.objects.get(slug='hello-admin')
        self.assertTrue(post.cover_image.name.startswith('blog/covers/'))
        self.client.logout()
        page = self.client.get(reverse('world:classic_post', args=['hello-admin']))
        self.assertContains(page, '<h2>A heading</h2>')
        self.assertContains(page, post.cover_image.url)
        self.assertContains(self.client.get(reverse('world:classic_blog')), 'Hello admin')

    def test_non_image_upload_is_rejected(self):
        res = self.client.post('/admin/world/blogpost/add/', {
            'title': 'Bad', 'slug': 'bad', 'excerpt': 'x', 'body': 'y', 'published': 'on', 'published_on': '2026-12-01',
            'cover_image': SimpleUploadedFile('evil.png', b'not an image', content_type='image/png'),
            'images-TOTAL_FORMS': '0', 'images-INITIAL_FORMS': '0', 'images-MIN_NUM_FORMS': '0', 'images-MAX_NUM_FORMS': '1000',
        })
        self.assertEqual(res.status_code, 200)
        self.assertFalse(BlogPost.objects.filter(slug='bad').exists())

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
        case = CaseStudy.objects.get(slug='trailmate')
        self.assertEqual(case.result_pairs()[0], ('4.8', 'store rating'))
        res = self.client.get(reverse('world:classic_about'))
        self.assertContains(res, "Hi, I'm Om Badhe")
        self.assertContains(res, 'My path')
        self.assertContains(res, 'M.Tech')
