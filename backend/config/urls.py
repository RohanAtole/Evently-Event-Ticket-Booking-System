from django.contrib import admin
from django.db import connection
from django.http import JsonResponse
from django.urls import include, path, re_path


def api_root(_request):
    """Informational root endpoint for the Evently REST API."""
    return JsonResponse(
        {
            "service": "evently-api",
            "status": "ok",
            "database": connection.vendor,
            "frontend_url": "http://localhost:5173",
            "endpoints": {
                "auth": [
                    "/api/auth/register",
                    "/api/auth/login",
                    "/api/auth/me",
                    "/api/auth/change-password",
                    "/api/auth/users",
                    "/api/auth/users/<id>/toggle-status",
                ],
                "events": [
                    "/api/events",
                    "/api/events/search",
                    "/api/events/analytics",
                    "/api/events/<id>",
                    "/api/events/<id>/book",
                    "/api/events/<id>/add-seats",
                ],
                "categories": ["/api/categories", "/api/categories/<id>"],
                "bookings": [
                    "/api/bookings/me",
                    "/api/bookings/all",
                    "/api/bookings/check-in",
                    "/api/bookings/payment/create-order",
                    "/api/bookings/payment/verify",
                    "/api/bookings/<id>/cancel",
                ],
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
