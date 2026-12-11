from django.urls import re_path

from .views import (
    AdminToggleUserStatusView,
    AdminUsersListView,
    ChangePasswordView,
    LoginView,
    MeView,
    RegisterView,
)

urlpatterns = [
    re_path(r"^register/?$", RegisterView.as_view(), name="auth-register"),
    re_path(r"^login/?$", LoginView.as_view(), name="auth-login"),
    re_path(r"^me/?$", MeView.as_view(), name="auth-me"),
    re_path(r"^change-password/?$", ChangePasswordView.as_view(), name="auth-change-password"),
    re_path(r"^users/?$", AdminUsersListView.as_view(), name="admin-users-list"),
    re_path(
        r"^users/(?P<pk>\d+)/toggle-status/?$",
        AdminToggleUserStatusView.as_view(),
        name="admin-user-toggle-status",
    ),
]
