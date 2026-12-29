from django.urls import path
from django.views.generic import RedirectView

from . import views

app_name = 'world'

urlpatterns = [
    path('', views.classic_home, name='classic'),
    path('world/', views.index, name='index'),
    path('api/contact/', views.contact_api, name='contact'),
    path('classic/', RedirectView.as_view(pattern_name='world:classic', query_string=True)),
    path('classic/services/', views.classic_services, name='classic_services'),
    path('classic/services/<slug:slug>/', views.classic_service, name='classic_service'),
    path('classic/about/', views.classic_about, name='classic_about'),
    path('classic/case-studies/', views.classic_cases, name='classic_cases'),
    path('classic/case-studies/<slug:slug>/', views.classic_case, name='classic_case'),
    path('classic/blog/', views.classic_blog, name='classic_blog'),
    path('classic/blog/<slug:slug>/', views.classic_post, name='classic_post'),
    path('classic/contact/', views.classic_contact, name='classic_contact'),
]
