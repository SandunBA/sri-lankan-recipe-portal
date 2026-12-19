from django.urls import path

from .views import (
    auth_status,
    change_password_view,
    login_view,
    logout_view,
    profile_view,
    register_view,
)

urlpatterns = [
    path('status/', auth_status, name='auth-status'),
    path('register/', register_view, name='auth-register'),
    path('login/', login_view, name='auth-login'),
    path('logout/', logout_view, name='auth-logout'),
    path('profile/', profile_view, name='auth-profile'),
    path('change-password/', change_password_view, name='auth-change-password'),
]
