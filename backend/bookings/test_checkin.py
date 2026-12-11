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
class TestCheckInAPI:
    """TDD suite for gate QR / booking reference check-in."""

    def test_admin_can_verify_and_check_in_valid_booking_once(self):
        admin = User.objects.create_user(username="adm_ci", email="adm_ci@evently.in", password="Pass123!", is_staff=True)
        cust = User.objects.create_user(username="cust_ci", email="cust_ci@evently.in", password="Pass123!")
        ev = Event.objects.create(
            event_code="CI-01",
            name="Check-In Event",
            venue="Pune",
            category="conference",
            date_time=timezone.now() + timedelta(days=2),
            ticket_price=Decimal("400.00"),
            seats_available=50,
        )
        booking = Booking.objects.create(
            user=cust,
            event=ev,
            tickets=2,
            total_price=Decimal("800.00"),
            status=Booking.STATUS_CONFIRMED,
        )

        # Customer cannot perform gate check-in
        assert (
            _auth_client(cust)
            .post("/api/bookings/check-in", {"booking_reference": booking.booking_reference}, format="json")
            .status_code
            == status.HTTP_403_FORBIDDEN
        )

        admin_client = _auth_client(admin)
        ok = admin_client.post(
            "/api/bookings/check-in",
            {"booking_reference": booking.booking_reference},
            format="json",
        )
        assert ok.status_code == status.HTTP_200_OK
        assert ok.data["checked_in"] is True
        assert ok.data["checked_in_at"] is not None

        # Second check-in is rejected as already used
        dup = admin_client.post(
            "/api/bookings/check-in",
            {"booking_reference": booking.booking_reference},
            format="json",
        )
        assert dup.status_code == status.HTTP_400_BAD_REQUEST

    def test_cannot_check_in_cancelled_or_unknown_booking(self):
        admin = User.objects.create_user(username="adm_ci2", email="adm_ci2@evently.in", password="Pass123!", is_staff=True)
        cust = User.objects.create_user(username="cust_ci2", email="cust_ci2@evently.in", password="Pass123!")
        ev = Event.objects.create(
            event_code="CI-02",
            name="Cancelled Check-In Event",
            venue="Pune",
            category="concert",
            date_time=timezone.now() + timedelta(days=2),
            ticket_price=Decimal("500.00"),
            seats_available=50,
        )
        cancelled = Booking.objects.create(
            user=cust,
            event=ev,
            tickets=1,
            total_price=Decimal("500.00"),
            status=Booking.STATUS_CANCELLED,
        )

        admin_client = _auth_client(admin)
        res_cancelled = admin_client.post(
            "/api/bookings/check-in",
            {"booking_reference": cancelled.booking_reference},
            format="json",
        )
        assert res_cancelled.status_code == status.HTTP_400_BAD_REQUEST

        res_unknown = admin_client.post(
            "/api/bookings/check-in",
            {"booking_reference": "EVT-NOPE999"},
            format="json",
        )
        assert res_unknown.status_code == status.HTTP_404_NOT_FOUND
