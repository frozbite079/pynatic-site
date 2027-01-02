from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.views.decorators.http import require_http_methods, require_POST, require_safe

from . import content
from .forms import ContactForm
from .models import BlogPost, CaseStudy, Service
from .notify import send_contact_email


def _posts(request=None):
    qs = BlogPost.objects.prefetch_related('images')
    return qs if request is not None and request.user.is_staff else qs.filter(published=True)


def _cases(request=None):
    qs = CaseStudy.objects.prefetch_related('images')
    return qs if request is not None and request.user.is_staff else qs.filter(published=True)


@require_safe
def index(request):
    services = [s.as_dict() for s in Service.objects.all()]
    interests = [s['title'] for s in services] + ['Something else']
    posts = [p.as_dict() for p in _posts()[:3]]
    return render(request, 'world/index.html', {'services': services, 'interests': interests, 'posts': posts, 'founder': content.FOUNDER})


@require_POST
def contact_api(request):
    form = ContactForm(request.POST)
    if form.is_valid():
        send_contact_email(form.save())
        return JsonResponse({'ok': True})
    return JsonResponse({'ok': False, 'errors': form.errors.get_json_data()}, status=400)


# ---- Classic (regular, non-3D) site ----------------------------------------

def _service_ctx(service):
    data = service.as_dict()
    data.update(content.EXTRAS.get(service.slug, content.DEFAULT_EXTRA))
    data['tagline'] = data.get('tagline') or service.tagline
    return data


def _classic_ctx(**extra):
    return {
        'brand': content.BRAND,
        'founder': content.FOUNDER,
        'all_services': [_service_ctx(s) for s in Service.objects.all()],
        **extra,
    }


@require_safe
def classic_home(request):
    return render(request, 'world/classic/home.html', _classic_ctx(
        process=content.PROCESS, faq=content.FAQ, active='home', quote=content.QUOTE,
        cases=[c.as_dict() for c in _cases()[:3]], posts=[p.as_dict() for p in _posts()[:3]],
    ))


@require_safe
def classic_services(request):
    return render(request, 'world/classic/services.html', _classic_ctx(engagements=content.ENGAGEMENTS, active='services'))


@require_safe
def classic_service(request, slug):
    service = get_object_or_404(Service, slug=slug)
    others = [s for s in _classic_ctx()['all_services'] if s['slug'] != slug]
    return render(request, 'world/classic/service_detail.html', _classic_ctx(
        service=_service_ctx(service), others=others, active='services',
    ))


@require_safe
def classic_about(request):
    return render(request, 'world/classic/about.html', _classic_ctx(process=content.PROCESS, active='about'))


@require_safe
def classic_cases(request):
    return render(request, 'world/classic/cases.html', _classic_ctx(
        cases=[c.as_dict() for c in _cases(request)], active='cases',
    ))


@require_safe
def classic_case(request, slug):
    case = get_object_or_404(_cases(request), slug=slug)
    others = [c.as_dict() for c in _cases().exclude(pk=case.pk)[:2]]
    return render(request, 'world/classic/case_detail.html', _classic_ctx(case=case.as_dict(), others=others, active='cases'))


@require_safe
def classic_blog(request):
    return render(request, 'world/classic/blog.html', _classic_ctx(
        posts=[p.as_dict() for p in _posts(request)], active='blog',
    ))


@require_safe
def classic_post(request, slug):
    post = get_object_or_404(_posts(request), slug=slug)
    more = [p.as_dict() for p in _posts().exclude(pk=post.pk)[:2]]
    return render(request, 'world/classic/post.html', _classic_ctx(post=post.as_dict(), more=more, active='blog'))


@require_http_methods(['GET', 'POST'])
def classic_contact(request):
    initial = {}
    if request.GET.get('interest'):
        initial['interest'] = request.GET['interest']
    if request.method == 'POST':
        form = ContactForm(request.POST)
        if form.is_valid():
            send_contact_email(form.save())
            return redirect(f"{reverse('world:classic_contact')}?sent=1")
    else:
        form = ContactForm(initial=initial)
    interests = [s['title'] for s in _classic_ctx()['all_services']] + ['Something else']
    return render(request, 'world/classic/contact.html', _classic_ctx(
        form=form, interests=interests, sent=request.GET.get('sent') == '1', faq=content.FAQ, active='contact',
    ), status=400 if form.is_bound and form.errors else 200)
