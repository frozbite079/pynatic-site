from django.test import TestCase
from django.urls import reverse

from .models import ContactMessage


class WorldTests(TestCase):
    def test_index_renders_seeded_services_from_database(self):
        res = self.client.get(reverse('world:index'))
        self.assertEqual(res.status_code, 200)
        for title in ('Web Development', 'AI Development', 'Desktop Application', 'Mobile App Development'):
            self.assertContains(res, title)
        self.assertContains(res, 'three.module.js')

    def test_3d_page_has_blog_stop_with_posts(self):
        from .content import POSTS
        res = self.client.get(reverse('world:index'))
        self.assertContains(res, 'id="blog"')
        self.assertContains(res, 'data-q="blog"')
        self.assertContains(res, reverse('world:classic_post', args=[POSTS[0]['slug']]))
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
