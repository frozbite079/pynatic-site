import io
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image

from chatbot.models import ChatConversation
from world.models import BlogPost, CaseStudy, PostImage

TEST_MEDIA = tempfile.mkdtemp()


def png(name='pic.png'):
    buf = io.BytesIO()
    Image.new('RGB', (20, 12), '#2f9e6b').save(buf, 'PNG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/png')


def formset_data(prefix='images', total=0, initial=0):
    return {
        f'{prefix}-TOTAL_FORMS': str(total), f'{prefix}-INITIAL_FORMS': str(initial),
        f'{prefix}-MIN_NUM_FORMS': '0', f'{prefix}-MAX_NUM_FORMS': '1000',
    }


def post_data(**extra):
    data = {
        'title': 'Hello dashboard', 'slug': '', 'tag': 'News', 'excerpt': 'Posted from the dashboard.',
        'body': 'First paragraph.\n\n## A heading\n\nSecond paragraph.', 'published': 'on',
        'published_on': '2026-12-01', **formset_data(),
    }
    data.update(extra)
    return data


@override_settings(MEDIA_ROOT=TEST_MEDIA)
class DashboardTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEST_MEDIA, ignore_errors=True)

    def setUp(self):
        self.staff = get_user_model().objects.create_user('boss', 'boss@example.com', 'pw-for-tests-123', is_staff=True)
        self.client.force_login(self.staff)

    def test_anonymous_and_non_staff_users_are_sent_to_sign_in(self):
        urls = [reverse('dashboard:home'), reverse('dashboard:posts'), reverse('dashboard:cases'), reverse('dashboard:posts_new')]
        self.client.logout()
        for url in urls:
            res = self.client.get(url)
            self.assertRedirects(res, f"{reverse('dashboard:login')}?next={url}", fetch_redirect_response=False)
        get_user_model().objects.create_user('visitor', password='pw-for-tests-123')
        self.client.login(username='visitor', password='pw-for-tests-123')
        self.assertEqual(self.client.get(reverse('dashboard:posts')).status_code, 302)

    def test_login_only_lets_staff_in_and_follows_next(self):
        self.client.logout()
        get_user_model().objects.create_user('visitor', password='pw-for-tests-123')
        bad = self.client.post(reverse('dashboard:login'), {'username': 'visitor', 'password': 'pw-for-tests-123'})
        self.assertContains(bad, 'does not have access', status_code=400)
        ok = self.client.post(reverse('dashboard:login'), {'username': 'boss', 'password': 'pw-for-tests-123', 'next': reverse('dashboard:cases')})
        self.assertRedirects(ok, reverse('dashboard:cases'))
        outside = self.client.post(reverse('dashboard:login'), {'username': 'boss', 'password': 'pw-for-tests-123', 'next': 'https://evil.example/'})
        self.assertRedirects(outside, reverse('dashboard:home'))

    def test_overview_and_lists_render(self):
        home = self.client.get(reverse('dashboard:home'))
        self.assertContains(home, 'Hello, boss')
        self.assertContains(home, 'Case studies')
        for name in ('posts', 'cases'):
            self.assertEqual(self.client.get(reverse(f'dashboard:{name}')).status_code, 200, name)
        self.assertContains(self.client.get(reverse('dashboard:posts'), {'q': 'zzz-nothing'}), 'matches your filters')
        self.assertNotContains(home, 'Messages')

    def test_create_post_with_cover_and_gallery_shows_on_the_site(self):
        data = post_data(cover_image=png('cover.png'), **formset_data(total=1))
        data['images-0-image'] = png('extra.png')
        data['images-0-caption'] = 'Extra shot'
        res = self.client.post(reverse('dashboard:posts_new'), data)
        post = BlogPost.objects.get(slug='hello-dashboard')
        self.assertRedirects(res, reverse('dashboard:posts_edit', args=[post.pk]))
        self.assertTrue(post.cover_image.name.startswith('blog/covers/'))
        self.assertEqual(post.images.get().caption, 'Extra shot')
        self.client.logout()
        page = self.client.get(reverse('world:classic_post', args=['hello-dashboard']))
        self.assertContains(page, '<h2>A heading</h2>')
        self.assertContains(page, post.cover_image.url)
        self.assertContains(page, post.images.get().image.url)

    def test_slug_is_unique_and_non_image_is_rejected(self):
        self.client.post(reverse('dashboard:posts_new'), post_data())
        self.client.post(reverse('dashboard:posts_new'), post_data())
        self.assertEqual(sorted(BlogPost.objects.filter(title='Hello dashboard').values_list('slug', flat=True)),
                         ['hello-dashboard', 'hello-dashboard-2'])
        bad = post_data(title='Bad', cover_image=SimpleUploadedFile('evil.png', b'not an image', content_type='image/png'))
        res = self.client.post(reverse('dashboard:posts_new'), bad)
        self.assertEqual(res.status_code, 400)
        self.assertFalse(BlogPost.objects.filter(title='Bad').exists())

    def test_edit_toggle_remove_gallery_image_and_delete_post(self):
        post = BlogPost.objects.create(title='Old', slug='old', excerpt='e', body='b', cover_image=png('c.png'))
        image = PostImage.objects.create(post=post, image=png('g.png'))
        data = post_data(title='New title', slug='old', **formset_data(total=1, initial=1))
        data.update({'images-0-id': image.pk, 'images-0-post': post.pk, 'images-0-DELETE': 'on', 'remove_cover': 'on'})
        self.client.post(reverse('dashboard:posts_edit', args=[post.pk]), data)
        post.refresh_from_db()
        self.assertEqual(post.title, 'New title')
        self.assertFalse(post.cover_image)
        self.assertEqual(post.images.count(), 0)

        self.client.post(reverse('dashboard:posts_toggle', args=[post.pk]))
        post.refresh_from_db()
        self.assertTrue(post.published is False)
        self.assertEqual(self.client.get(reverse('dashboard:posts_delete', args=[post.pk])).status_code, 200)
        self.client.post(reverse('dashboard:posts_delete', args=[post.pk]))
        self.assertFalse(BlogPost.objects.filter(pk=post.pk).exists())

    def test_create_case_study_and_validate_colour(self):
        data = {
            'title': 'Big Project', 'slug': '', 'client': 'ACME', 'kind': 'ai', 'year': '2026', 'accent': '#123abc',
            'summary': 's', 'challenge': 'c', 'solution': 'sol', 'results': '9 days | to launch', 'stack': 'Django, React',
            'published': 'on', 'order': '1', **formset_data(),
        }
        self.assertEqual(self.client.post(reverse('dashboard:cases_new'), {**data, 'accent': 'red'}).status_code, 400)
        self.client.post(reverse('dashboard:cases_new'), data)
        case = CaseStudy.objects.get(slug='big-project')
        self.assertEqual(case.result_pairs(), [('9 days', 'to launch')])

    def test_case_study_cover_and_gallery_images_show_on_the_site(self):
        data = {
            'title': 'Pic Project', 'slug': '', 'client': 'ACME', 'kind': 'web', 'year': '2026', 'accent': '#123abc',
            'summary': 's', 'challenge': 'c', 'solution': 'sol', 'published': 'on', 'order': '1',
            'cover_image': png('cover.png'), **formset_data(total=2),
            'images-0-image': png('a.png'), 'images-0-caption': 'First screen',
            'images-1-image': png('b.png'), 'images-1-caption': 'Second screen',
        }
        self.client.post(reverse('dashboard:cases_new'), data)
        case = CaseStudy.objects.get(slug='pic-project')
        self.assertTrue(case.cover_image.name.startswith('cases/covers/'))
        self.assertEqual(case.images.count(), 2)
        self.client.logout()
        page = self.client.get(reverse('world:classic_case', args=['pic-project']))
        self.assertContains(page, case.cover_image.url)
        self.assertContains(page, 'First screen')

    def test_only_blogs_and_case_studies_are_managed_here(self):
        for url in ('/admin/', '/dashboard/services/', '/dashboard/messages/'):
            self.assertEqual(self.client.get(url).status_code, 404, url)
        home = self.client.get(reverse('dashboard:home'))
        self.assertContains(home, 'Blog posts')
        self.assertContains(home, 'Case studies')


class ChatHistoryDashboardTests(TestCase):
    def setUp(self):
        self.conv = ChatConversation.objects.create(uid='3f2b8c1e-5d0a-4b7e-9c11-0a1b2c3d4e5f', first_page='/classic/')
        self.conv.messages.create(role='user', content='How much for a <b>mobile</b> app?')
        self.conv.messages.create(role='assistant', content='Usually 6 to 12 weeks.', open_path='/classic/services/')
        ChatConversation.objects.create(uid='11111111-1111-4111-8111-111111111111').messages.create(role='user', content='hello there')

    def login(self):
        self.client.force_login(get_user_model().objects.create_user('boss', password='pw-for-tests-123', is_staff=True))

    def test_staff_only(self):
        for url in (reverse('dashboard:chats'), reverse('dashboard:chats_detail', args=[self.conv.pk])):
            self.assertEqual(self.client.get(url).status_code, 302, url)
        self.client.post(reverse('dashboard:chats_delete', args=[self.conv.pk]))
        self.assertTrue(ChatConversation.objects.filter(pk=self.conv.pk).exists())

    def test_list_search_transcript_and_delete(self):
        self.login()
        res = self.client.get(reverse('dashboard:chats'))
        self.assertContains(res, 'How much for a &lt;b&gt;mobile&lt;/b&gt; app?')
        self.assertContains(res, 'hello there')
        found = self.client.get(reverse('dashboard:chats'), {'q': 'weeks'})
        self.assertContains(found, 'mobile')
        self.assertNotContains(found, 'hello there')
        detail = self.client.get(reverse('dashboard:chats_detail', args=[self.conv.pk]))
        self.assertContains(detail, 'Usually 6 to 12 weeks.')
        self.assertContains(detail, '/classic/services/')
        self.client.post(reverse('dashboard:chats_delete', args=[self.conv.pk]))
        self.assertFalse(ChatConversation.objects.filter(pk=self.conv.pk).exists())
        self.assertEqual(ChatConversation.objects.count(), 1)
