from django.contrib import admin
from django.urls import include, path, re_path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    re_path(r"^api/events/?", include("events.urls")),
    re_path(r"^api/bookings/?", include("bookings.urls")),
]
