from dataclasses import dataclass
from typing import Callable

from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import user_passes_test
from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import Count, Q
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse, reverse_lazy
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_http_methods, require_POST

from chatbot.models import ChatConversation
from world.models import BlogPost, CaseStudy

from .forms import BlogPostForm, CaseImageFormSet, CaseStudyForm, PostImageFormSet, StaffLoginForm

PAGE_SIZE = 12

staff_required = user_passes_test(
    lambda u: u.is_active and u.is_staff, login_url=reverse_lazy('dashboard:login'),
)


@dataclass
class Resource:
    key: str
    model: type
    form: type
    formset: type
    singular: str
    plural: str
    columns: tuple
    row: Callable
    search: tuple
    public_url: Callable
    blurb: str = ''


def _post_row(p):
    return {
        'title': p.title, 'thumb': p.cover_image.url if p.cover_image else '',
        'cells': [p.tag or '—', p.published_on.strftime('%d %b %Y'), f'{p.read_minutes} min read'],
        'published': p.published,
    }


def _case_row(c):
    return {
        'title': c.title, 'thumb': c.cover_image.url if c.cover_image else '', 'accent': c.accent,
        'cells': [c.client, c.get_kind_display(), c.year, c.order], 'published': c.published,
    }


RESOURCES = {
    'posts': Resource(
        'posts', BlogPost, BlogPostForm, PostImageFormSet, 'blog post', 'Blog posts', ('Tag', 'Date', 'Length'), _post_row,
        ('title', 'excerpt', 'tag', 'body'),
        public_url=lambda o: reverse('world:classic_post', args=[o.slug]),
        blurb='Articles shown on the Blogs page and in the 3D reading pavilion.',
    ),
    'cases': Resource(
        'cases', CaseStudy, CaseStudyForm, CaseImageFormSet, 'case study', 'Case studies',
        ('Client', 'Type', 'Year', 'Order'), _case_row, ('title', 'client', 'summary'),
        public_url=lambda o: reverse('world:classic_case', args=[o.slug]),
        blurb='Projects shown on the Case Study page and the home page.',
    ),
}


def _resource(kind):
    try:
        return RESOURCES[kind]
    except KeyError:
        raise Http404


def page(request, template, section, status=200, **ctx):
    ctx['section'] = section
    return render(request, template, ctx, status=status)


def _safe_next(request, fallback):
    target = request.POST.get('next') or request.GET.get('next') or ''
    ok = url_has_allowed_host_and_scheme(target, allowed_hosts={request.get_host()}, require_https=request.is_secure())
    return target if ok else fallback


# ---- Sign in / out ----------------------------------------------------------

@require_http_methods(['GET', 'POST'])
def login_view(request):
    home = reverse('dashboard:home')
    if request.user.is_authenticated and request.user.is_staff:
        return redirect(_safe_next(request, home))
    form = StaffLoginForm(request, data=request.POST or None)
    if request.method == 'POST' and form.is_valid():
        login(request, form.get_user())
        return redirect(_safe_next(request, home))
    return render(request, 'dashboard/login.html', {
        'form': form, 'next': request.GET.get('next', ''),
    }, status=400 if form.is_bound and form.errors else 200)


@require_POST
def logout_view(request):
    logout(request)
    return redirect('dashboard:login')


# ---- Overview ---------------------------------------------------------------

@staff_required
def home(request):
    stats = [
        {'label': 'Blog posts', 'value': BlogPost.objects.count(), 'note': f'{BlogPost.objects.filter(published=False).count()} draft(s)', 'url': reverse('dashboard:posts')},
        {'label': 'Case studies', 'value': CaseStudy.objects.count(), 'note': f'{CaseStudy.objects.filter(published=False).count()} draft(s)', 'url': reverse('dashboard:cases')},
        {'label': 'AI chats', 'value': ChatConversation.objects.count(), 'note': 'saved conversations', 'url': reverse('dashboard:chats')},
    ]
    return page(
        request, 'dashboard/home.html', 'home', stats=stats,
        recent_posts=BlogPost.objects.all()[:5],
        recent_cases=CaseStudy.objects.all()[:5],
    )


# ---- Blog posts and case studies ---------------------------------------------

def _paginate(request, qs):
    return Paginator(qs, PAGE_SIZE).get_page(request.GET.get('page'))


@staff_required
def item_list(request, kind):
    res = _resource(kind)
    qs = res.model.objects.all()
    q = request.GET.get('q', '').strip()
    status = request.GET.get('status', '')
    if q:
        query = Q()
        for field in res.search:
            query |= Q(**{f'{field}__icontains': q})
        qs = qs.filter(query)
    if status in ('published', 'draft'):
        qs = qs.filter(published=status == 'published')
    page_obj = _paginate(request, qs)
    rows = []
    for obj in page_obj:
        row = res.row(obj)
        row.update(pk=obj.pk, edit_url=reverse(f'dashboard:{kind}_edit', args=[obj.pk]), view_url=res.public_url(obj))
        rows.append(row)
    return page(
        request, 'dashboard/list.html', kind, res=res, rows=rows, page_obj=page_obj, q=q, filter_status=status,
        total=res.model.objects.count(),
    )


@staff_required
@require_http_methods(['GET', 'POST'])
def item_edit(request, kind, pk=None):
    res = _resource(kind)
    obj = get_object_or_404(res.model, pk=pk) if pk else None
    bound = request.method == 'POST'
    form = res.form(request.POST if bound else None, request.FILES if bound else None, instance=obj)
    formset = res.formset(request.POST if bound else None, request.FILES if bound else None, instance=obj or res.model())
    if bound and form.is_valid() and formset.is_valid():
        with transaction.atomic():
            saved = form.save()
            formset.instance = saved
            formset.save()
        messages.success(request, f'Saved “{saved}”.')
        return redirect(f'dashboard:{kind}_edit', pk=saved.pk)
    if bound:
        messages.error(request, 'Some fields need your attention. Nothing was saved.')
    return page(
        request, 'dashboard/form.html', kind, status=400 if bound else 200,
        res=res, obj=obj, form=form, formset=formset, view_url=res.public_url(obj) if obj else '',
    )


@staff_required
@require_http_methods(['GET', 'POST'])
def item_delete(request, kind, pk):
    res = _resource(kind)
    obj = get_object_or_404(res.model, pk=pk)
    if request.method == 'POST':
        name = str(obj)
        obj.delete()
        messages.success(request, f'Deleted “{name}”.')
        return redirect(f'dashboard:{kind}')
    return page(request, 'dashboard/confirm_delete.html', kind, res=res, obj=obj, cancel_url=reverse(f'dashboard:{kind}_edit', args=[pk]))


@staff_required
@require_POST
def item_toggle(request, kind, pk):
    obj = get_object_or_404(_resource(kind).model, pk=pk)
    obj.published = not obj.published
    obj.save(update_fields=['published'])
    messages.success(request, f'“{obj}” is now {"published" if obj.published else "a draft"}.')
    return redirect(_safe_next(request, reverse(f'dashboard:{kind}')))


# ---- AI chat history ----------------------------------------------------------

@staff_required
def chat_list(request):
    qs = ChatConversation.objects.annotate(total=Count('messages')).order_by('-updated_at', '-pk')
    q = request.GET.get('q', '').strip()
    if q:
        qs = qs.filter(messages__content__icontains=q).distinct()
    page_obj = _paginate(request, qs)
    rows = []
    for conv in page_obj:
        first = conv.messages.filter(role='user').first()
        rows.append({'conv': conv, 'first': first.content if first else '—'})
    return page(
        request, 'dashboard/chats.html', 'chats', rows=rows, page_obj=page_obj, q=q,
        total=ChatConversation.objects.count(),
    )


@staff_required
def chat_detail(request, pk):
    conv = get_object_or_404(ChatConversation, pk=pk)
    return page(request, 'dashboard/chat_detail.html', 'chats', conv=conv, messages_list=conv.messages.all())


@staff_required
@require_http_methods(['GET', 'POST'])
def chat_delete(request, pk):
    conv = get_object_or_404(ChatConversation, pk=pk)
    if request.method == 'POST':
        conv.delete()
        messages.success(request, 'Deleted the conversation.')
        return redirect('dashboard:chats')
    return page(request, 'dashboard/chat_delete.html', 'chats', conv=conv)
