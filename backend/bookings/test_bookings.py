from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from events.models import Event

User = get_user_model()


def _auth_client(user):
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def user_alice(db):
    return User.objects.create_user(
        username="alice",
        email="alice@evently.in",
        password="AlicePass123!",
    )


@pytest.fixture
def user_bob(db):
    return User.objects.create_user(
        username="bob",
        email="bob@evently.in",
        password="BobPass123!",
    )


@pytest.fixture
def upcoming_event(db):
    return Event.objects.create(
        event_code="PTS-2026",
        name="Pune Tech Summit 2026",
        venue="JW Marriott Convention, Pune",
        category="conference",
        date_time=timezone.now() + timedelta(days=10),
        ticket_price=Decimal("499.00"),
        seats_available=10,
    )


@pytest.fixture
def past_event(db):
    return Event.objects.create(
        event_code="PAST-2026",
        name="Yesterday Meetup",
        venue="Pune",
        category="conference",
        date_time=timezone.now() - timedelta(hours=2),
        ticket_price=Decimal("250.00"),
        seats_available=15,
    )


@pytest.mark.django_db
class TestBookingsAndCancellationAPI:
    """TDD suite for ticket booking, business rules, and cancellation."""

    def test_booking_endpoints_require_authentication(self, upcoming_event):
        client = APIClient()
        assert client.post(f"/api/events/{upcoming_event.id}/book", {"tickets": 1}, format="json").status_code == status.HTTP_401_UNAUTHORIZED
        assert client.get("/api/bookings/me").status_code == status.HTTP_401_UNAUTHORIZED
        assert client.post("/api/bookings/1/cancel").status_code == status.HTTP_401_UNAUTHORIZED

    def test_book_tickets_creates_confirmed_booking_and_decrements_seats(self, user_alice, upcoming_event):
        client = _auth_client(user_alice)
        res = client.post(
            f"/api/events/{upcoming_event.id}/book",
            {"tickets": 3},
            format="json",
        )

        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["tickets"] == 3
        assert Decimal(str(res.data["total_price"])) == Decimal("1497.00")
        assert res.data["status"] == "confirmed"
        assert res.data["booked_at"] is not None
        assert res.data["event"]["id"] == upcoming_event.id

        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 7

        # Snapshot check: changing ticket_price later must not change past booking total_price
        upcoming_event.ticket_price = Decimal("999.00")
        upcoming_event.save()
        my_res = client.get("/api/bookings/me")
        assert my_res.status_code == status.HTTP_200_OK
        assert Decimal(str(my_res.data[0]["total_price"])) == Decimal("1497.00")

    def test_book_rejects_invalid_ticket_counts_without_changing_seats(self, user_alice, upcoming_event):
        client = _auth_client(user_alice)
        for bad_tickets in [0, -2, 1.5, "two", True, None]:
            res = client.post(
                f"/api/events/{upcoming_event.id}/book",
                {"tickets": bad_tickets},
                format="json",
            )
            assert res.status_code == status.HTTP_400_BAD_REQUEST

        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 10

    def test_book_rejects_more_tickets_than_available(self, user_alice, upcoming_event):
        client = _auth_client(user_alice)
        res = client.post(
            f"/api/events/{upcoming_event.id}/book",
            {"tickets": 11},
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST

        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 10

    def test_book_rejects_past_event(self, user_alice, past_event):
        client = _auth_client(user_alice)
        res = client.post(
            f"/api/events/{past_event.id}/book",
            {"tickets": 1},
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST

        past_event.refresh_from_db()
        assert past_event.seats_available == 15

    def test_my_bookings_only_returns_logged_in_users_bookings(self, user_alice, user_bob, upcoming_event):
        alice_client = _auth_client(user_alice)
        bob_client = _auth_client(user_bob)

        alice_client.post(f"/api/events/{upcoming_event.id}/book", {"tickets": 2}, format="json")
        bob_client.post(f"/api/events/{upcoming_event.id}/book", {"tickets": 1}, format="json")

        alice_list = alice_client.get("/api/bookings/me")
        bob_list = bob_client.get("/api/bookings/me")

        assert alice_list.status_code == status.HTTP_200_OK
        assert len(alice_list.data) == 1
        assert alice_list.data[0]["tickets"] == 2

        assert bob_list.status_code == status.HTTP_200_OK
        assert len(bob_list.data) == 1
        assert bob_list.data[0]["tickets"] == 1

    def test_cancel_booking_enforces_ownership_restores_seats_and_blocks_double_cancel(
        self, user_alice, user_bob, upcoming_event
    ):
        alice_client = _auth_client(user_alice)
        bob_client = _auth_client(user_bob)

        booking = alice_client.post(
            f"/api/events/{upcoming_event.id}/book",
            {"tickets": 4},
            format="json",
        ).data
        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 6

        # Bob cannot cancel Alice's booking
        forbidden = bob_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert forbidden.status_code == status.HTTP_403_FORBIDDEN
        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 6

        # Alice cancels successfully
        cancelled = alice_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert cancelled.status_code == status.HTTP_200_OK
        assert cancelled.data["status"] == "cancelled"
        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 10

        # Cannot cancel twice
        double_cancel = alice_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert double_cancel.status_code == status.HTTP_400_BAD_REQUEST
        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 10

    def test_cannot_cancel_booking_after_event_started(self, user_alice, upcoming_event):
        alice_client = _auth_client(user_alice)
        booking = alice_client.post(
            f"/api/events/{upcoming_event.id}/book",
            {"tickets": 2},
            format="json",
        ).data

        # Simulate event start time passing
        upcoming_event.refresh_from_db()
        upcoming_event.date_time = timezone.now() - timedelta(minutes=1)
        upcoming_event.save(update_fields=["date_time"])

        late_cancel = alice_client.post(f"/api/bookings/{booking['id']}/cancel")
        assert late_cancel.status_code == status.HTTP_400_BAD_REQUEST

        upcoming_event.refresh_from_db()
        assert upcoming_event.seats_available == 8

    def test_admin_all_bookings_endpoint_requires_admin(self, user_alice, upcoming_event):
        admin_user = User.objects.create_user(
            username="admin_bookings",
            email="admin_b@evently.in",
            password="AdminPass123!",
            is_staff=True,
        )
        alice_client = _auth_client(user_alice)
        alice_client.post(f"/api/events/{upcoming_event.id}/book", {"tickets": 2}, format="json")

        assert alice_client.get("/api/bookings/all").status_code == status.HTTP_403_FORBIDDEN

        admin_client = _auth_client(admin_user)
        res = admin_client.get("/api/bookings/all")
        assert res.status_code == status.HTTP_200_OK
        assert len(res.data) == 1
        assert res.data[0]["username"] == "alice"
