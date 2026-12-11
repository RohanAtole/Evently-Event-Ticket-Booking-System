import hashlib
import hmac
from datetime import timedelta
from decimal import Decimal
from unittest.mock import patch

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


@pytest.fixture
def buyer(db):
    return User.objects.create_user(
        username="buyer",
        email="buyer@evently.in",
        password="BuyerPass123!",
    )


@pytest.fixture
def ticket_event(db):
    return Event.objects.create(
        event_code="PAY-01",
        name="Razorpay Test Concert",
        venue="Mumbai Arena",
        category="concert",
        date_time=timezone.now() + timedelta(days=7),
        ticket_price=Decimal("499.00"),
        seats_available=20,
    )


@pytest.mark.django_db
class TestRazorpayPaymentAPI:
    """TDD suite for Razorpay order creation and HMAC signature verification."""

    def test_payment_endpoints_require_authentication(self, ticket_event):
        client = APIClient()
        assert (
            client.post(
                "/api/bookings/payment/create-order",
                {"event_id": ticket_event.id, "tickets": 2},
                format="json",
            ).status_code
            == status.HTTP_401_UNAUTHORIZED
        )
        assert (
            client.post("/api/bookings/payment/verify", {}, format="json").status_code
            == status.HTTP_401_UNAUTHORIZED
        )

    def test_create_order_validates_seats_and_returns_public_key_only(
        self, buyer, ticket_event, settings
    ):
        settings.RAZORPAY_KEY_ID = "rzp_test_sample_public"
        settings.RAZORPAY_KEY_SECRET = "sample_secret_should_not_leak"
        client = _auth_client(buyer)

        # Rejects overbooking
        over = client.post(
            "/api/bookings/payment/create-order",
            {"event_id": ticket_event.id, "tickets": 99},
            format="json",
        )
        assert over.status_code == status.HTTP_400_BAD_REQUEST

        with patch("bookings.services.create_razorpay_order") as mock_rzp:
            mock_rzp.return_value = {
                "id": "order_test_12345",
                "amount": 99800,
                "currency": "INR",
            }
            res = client.post(
                "/api/bookings/payment/create-order",
                {"event_id": ticket_event.id, "tickets": 2},
                format="json",
            )

        assert res.status_code == status.HTTP_200_OK
        assert res.data["order_id"] == "order_test_12345"
        assert res.data["amount"] == 99800
        assert res.data["currency"] == "INR"
        assert res.data["key_id"] == "rzp_test_sample_public"
        assert "sample_secret_should_not_leak" not in str(res.data)
        mock_rzp.assert_called_once()

    def test_verify_payment_rejects_invalid_signature_without_booking(
        self, buyer, ticket_event, settings
    ):
        settings.RAZORPAY_KEY_ID = "rzp_test_sample_public"
        settings.RAZORPAY_KEY_SECRET = "sample_secret_key"
        client = _auth_client(buyer)

        res = client.post(
            "/api/bookings/payment/verify",
            {
                "event_id": ticket_event.id,
                "tickets": 2,
                "razorpay_order_id": "order_123",
                "razorpay_payment_id": "pay_456",
                "razorpay_signature": "tampered_signature",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST
        ticket_event.refresh_from_db()
        assert ticket_event.seats_available == 20
        assert Booking.objects.count() == 0

    def test_verify_payment_with_valid_signature_creates_booking_and_decrements_seats(
        self, buyer, ticket_event, settings
    ):
        settings.RAZORPAY_KEY_ID = "rzp_test_sample_public"
        settings.RAZORPAY_KEY_SECRET = "sample_secret_key"
        client = _auth_client(buyer)

        order_id = "order_valid_999"
        payment_id = "pay_valid_888"
        signature = hmac.new(
            b"sample_secret_key",
            f"{order_id}|{payment_id}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        res = client.post(
            "/api/bookings/payment/verify",
            {
                "event_id": ticket_event.id,
                "tickets": 3,
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["tickets"] == 3
        assert Decimal(str(res.data["total_price"])) == Decimal("1497.00")
        assert res.data["payment_id"] == payment_id
        assert res.data["payment_order_id"] == order_id

        ticket_event.refresh_from_db()
        assert ticket_event.seats_available == 17
