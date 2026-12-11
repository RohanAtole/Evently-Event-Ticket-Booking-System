from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path


def api_root(_request):
    """Informational root endpoint for the Evently REST API."""
    return JsonResponse(
        {
            "service": "evently-api",
            "status": "ok",
            "frontend_url": "http://localhost:5173",
            "endpoints": {
                "auth": ["/api/auth/register", "/api/auth/login", "/api/auth/me"],
                "events": [
                    "/api/events",
                    "/api/events/search",
                    "/api/events/<id>/book",
                    "/api/events/<id>/add-seats",
                ],
                "bookings": ["/api/bookings/me", "/api/bookings/<id>/cancel"],
            },
        }
    )


urlpatterns = [
    path("", api_root, name="api-root"),
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    re_path(r"^api/events/?", include("events.urls")),
    re_path(r"^api/categories/?", include("events.categories_urls")),
    re_path(r"^api/bookings/?", include("bookings.urls")),
]
