from django.urls import path

from . import views

app_name = 'dashboard'

urlpatterns = [
    path('', views.home, name='home'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('chats/', views.chat_list, name='chats'),
    path('chats/<int:pk>/', views.chat_detail, name='chats_detail'),
    path('chats/<int:pk>/delete/', views.chat_delete, name='chats_delete'),
]

for _kind in views.RESOURCES:
    urlpatterns += [
        path(f'{_kind}/', views.item_list, {'kind': _kind}, name=_kind),
        path(f'{_kind}/new/', views.item_edit, {'kind': _kind}, name=f'{_kind}_new'),
        path(f'{_kind}/<int:pk>/', views.item_edit, {'kind': _kind}, name=f'{_kind}_edit'),
        path(f'{_kind}/<int:pk>/delete/', views.item_delete, {'kind': _kind}, name=f'{_kind}_delete'),
        path(f'{_kind}/<int:pk>/toggle/', views.item_toggle, {'kind': _kind}, name=f'{_kind}_toggle'),
    ]
