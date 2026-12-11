from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from bookings.models import Booking
from events.models import Event

User = get_user_model()


def _auth_client(user):
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.mark.django_db
class TestCategoriesAndAnalyticsAPI:
    """TDD suite for Category Management and Admin Analytics endpoints."""

    def test_categories_crud_and_permissions(self):
        admin = User.objects.create_user(username="adm_c", email="adm_c@evently.in", password="Pass123!", is_staff=True)
        cust = User.objects.create_user(username="cust_c", email="cust_c@evently.in", password="Pass123!")

        cust_client = _auth_client(cust)
        admin_client = _auth_client(admin)

        assert cust_client.post("/api/categories", {"name": "Music"}, format="json").status_code == status.HTTP_403_FORBIDDEN

        created = admin_client.post(
            "/api/categories",
            {"name": "Concert", "description": "Live music & concerts"},
            format="json",
        )
        assert created.status_code == status.HTTP_201_CREATED
        assert created.data["slug"] == "concert"

        dup = admin_client.post("/api/categories", {"name": "concert"}, format="json")
        assert dup.status_code == status.HTTP_400_BAD_REQUEST

        listed = cust_client.get("/api/categories")
        assert listed.status_code == status.HTTP_200_OK
        assert len(listed.data) == 1

        updated = admin_client.put(
            f"/api/categories/{created.data['id']}",
            {"name": "Concerts", "description": "Updated desc", "is_active": True},
            format="json",
        )
        assert updated.status_code == status.HTTP_200_OK
        assert updated.data["name"] == "Concerts"

        deleted = admin_client.delete(f"/api/categories/{created.data['id']}")
        assert deleted.status_code == status.HTTP_204_NO_CONTENT

    def test_admin_analytics_endpoint_summarizes_revenue_and_categories(self):
        admin = User.objects.create_user(username="adm_a", email="adm_a@evently.in", password="Pass123!", is_staff=True)
        cust = User.objects.create_user(username="cust_a", email="cust_a@evently.in", password="Pass123!")

        ev = Event.objects.create(
            event_code="AN-01",
            name="Analytics Conf",
            venue="Pune",
            category="conference",
            date_time=timezone.now() + timedelta(days=5),
            ticket_price=Decimal("500.00"),
            seats_available=98,
        )
        Booking.objects.create(
            user=cust,
            event=ev,
            tickets=2,
            total_price=Decimal("1000.00"),
            status=Booking.STATUS_CONFIRMED,
        )

        assert _auth_client(cust).get("/api/events/analytics").status_code == status.HTTP_403_FORBIDDEN

        res = _auth_client(admin).get("/api/events/analytics")
        assert res.status_code == status.HTTP_200_OK
        assert res.data["total_events"] == 1
        assert res.data["total_tickets_sold"] == 2
        assert Decimal(str(res.data["total_revenue"])) == Decimal("1000.00")
        assert len(res.data["by_category"]) == 1
        assert len(res.data["by_event"]) == 1
