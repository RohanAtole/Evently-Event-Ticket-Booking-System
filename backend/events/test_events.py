from datetime import timedelta
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


def _auth_client(user):
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        username="admin",
        email="admin@evently.in",
        password="AdminPass123!",
        is_staff=True,
    )


@pytest.fixture
def customer_user(db):
    return User.objects.create_user(
        username="customer",
        email="customer@evently.in",
        password="CustomerPass123!",
        is_staff=False,
    )


@pytest.mark.django_db
class TestEventsCRUDAndSeatsAPI:
    """TDD suite for Events CRUD, unique event_code rule, and seat additions."""

    def test_unauthenticated_requests_are_rejected(self):
        client = APIClient()
        assert client.get("/api/events").status_code == status.HTTP_401_UNAUTHORIZED
        assert client.post("/api/events", {}, format="json").status_code == status.HTTP_401_UNAUTHORIZED
        assert client.put("/api/events/1", {}, format="json").status_code == status.HTTP_401_UNAUTHORIZED
        assert client.delete("/api/events/1").status_code == status.HTTP_401_UNAUTHORIZED
        assert client.post("/api/events/1/add-seats", {"seats": 10}, format="json").status_code == status.HTTP_401_UNAUTHORIZED

    def test_non_admin_cannot_create_update_delete_or_add_seats(self, customer_user, admin_user):
        admin_client = _auth_client(admin_user)
        future_dt = (timezone.now() + timedelta(days=10)).isoformat()
        created = admin_client.post(
            "/api/events",
            {
                "event_code": "PTS-2026",
                "name": "Pune Tech Summit 2026",
                "venue": "JW Marriott Convention, Pune",
                "category": "conference",
                "date_time": future_dt,
                "ticket_price": "499.00",
                "seats_available": 100,
            },
            format="json",
        )
        assert created.status_code == status.HTTP_201_CREATED
        event_id = created.data["id"]

        customer_client = _auth_client(customer_user)
        assert customer_client.post("/api/events", {}, format="json").status_code == status.HTTP_403_FORBIDDEN
        assert customer_client.put(f"/api/events/{event_id}", {}, format="json").status_code == status.HTTP_403_FORBIDDEN
        assert customer_client.delete(f"/api/events/{event_id}").status_code == status.HTTP_403_FORBIDDEN
        assert (
            customer_client.post(f"/api/events/{event_id}/add-seats", {"seats": 20}, format="json").status_code
            == status.HTTP_403_FORBIDDEN
        )

    def test_admin_can_create_event_and_duplicate_code_is_rejected(self, admin_user):
        client = _auth_client(admin_user)
        future_dt = (timezone.now() + timedelta(days=14)).isoformat()
        payload = {
            "event_code": "LMF-2026",
            "name": "Live Music Festival",
            "venue": "Mahalaxmi Lawns, Mumbai",
            "category": "concert",
            "date_time": future_dt,
            "ticket_price": "799.00",
            "seats_available": 250,
            "description": "Open-air evening of live indie bands.",
        }
        first = client.post("/api/events", payload, format="json")
        assert first.status_code == status.HTTP_201_CREATED
        assert first.data["event_code"] == "LMF-2026"
        assert Decimal(str(first.data["ticket_price"])) == Decimal("799.00")
        assert first.data["seats_available"] == 250

        dup = client.post("/api/events", {**payload, "event_code": "lmf-2026", "name": "Another Fest"}, format="json")
        assert dup.status_code == status.HTTP_400_BAD_REQUEST
        assert "event_code" in dup.data

    def test_create_rejects_negative_price_or_seats(self, admin_user):
        client = _auth_client(admin_user)
        future_dt = (timezone.now() + timedelta(days=5)).isoformat()

        bad_price = client.post(
            "/api/events",
            {
                "event_code": "BAD-PRICE",
                "name": "Bad Price Event",
                "venue": "Pune",
                "category": "concert",
                "date_time": future_dt,
                "ticket_price": "-10.00",
                "seats_available": 10,
            },
            format="json",
        )
        assert bad_price.status_code == status.HTTP_400_BAD_REQUEST

        bad_seats = client.post(
            "/api/events",
            {
                "event_code": "BAD-SEATS",
                "name": "Bad Seats Event",
                "venue": "Pune",
                "category": "concert",
                "date_time": future_dt,
                "ticket_price": "100.00",
                "seats_available": -5,
            },
            format="json",
        )
        assert bad_seats.status_code == status.HTTP_400_BAD_REQUEST

    def test_list_events_returns_only_upcoming_events_by_default(self, admin_user, customer_user):
        from events.models import Event

        Event.objects.create(
            event_code="PAST-01",
            name="Past Conference",
            venue="Delhi",
            category="conference",
            date_time=timezone.now() - timedelta(days=2),
            ticket_price=Decimal("300.00"),
            seats_available=50,
        )
        Event.objects.create(
            event_code="UP-02",
            name="Later Event",
            venue="Mumbai",
            category="concert",
            date_time=timezone.now() + timedelta(days=20),
            ticket_price=Decimal("500.00"),
            seats_available=80,
        )
        Event.objects.create(
            event_code="UP-01",
            name="Sooner Event",
            venue="Pune",
            category="sports",
            date_time=timezone.now() + timedelta(days=5),
            ticket_price=Decimal("250.00"),
            seats_available=40,
        )

        client = _auth_client(customer_user)
        res = client.get("/api/events")
        assert res.status_code == status.HTTP_200_OK
        codes = [item["event_code"] for item in res.data]
        assert codes == ["UP-01", "UP-02"]

    def test_admin_can_update_and_delete_event_with_unique_code_check(self, admin_user):
        client = _auth_client(admin_user)
        future_dt = (timezone.now() + timedelta(days=15)).isoformat()
        ev1 = client.post(
            "/api/events",
            {
                "event_code": "EVT-1",
                "name": "Event One",
                "venue": "Pune",
                "category": "theatre",
                "date_time": future_dt,
                "ticket_price": "400.00",
                "seats_available": 50,
            },
            format="json",
        ).data
        ev2 = client.post(
            "/api/events",
            {
                "event_code": "EVT-2",
                "name": "Event Two",
                "venue": "Mumbai",
                "category": "concert",
                "date_time": future_dt,
                "ticket_price": "600.00",
                "seats_available": 75,
            },
            format="json",
        ).data

        # Keeping same code on update succeeds
        update_ok = client.put(
            f"/api/events/{ev1['id']}",
            {
                "event_code": "EVT-1",
                "name": "Event One Updated",
                "venue": "Pune Convention Hall",
                "category": "theatre",
                "date_time": future_dt,
                "ticket_price": "450.00",
                "seats_available": 60,
            },
            format="json",
        )
        assert update_ok.status_code == status.HTTP_200_OK
        assert update_ok.data["name"] == "Event One Updated"

        # Colliding with another event's code fails
        update_conflict = client.put(
            f"/api/events/{ev1['id']}",
            {
                "event_code": "EVT-2",
                "name": "Event One Conflict",
                "venue": "Pune",
                "category": "theatre",
                "date_time": future_dt,
                "ticket_price": "450.00",
                "seats_available": 60,
            },
            format="json",
        )
        assert update_conflict.status_code == status.HTTP_400_BAD_REQUEST
        assert "event_code" in update_conflict.data

        # Delete works
        deleted = client.delete(f"/api/events/{ev2['id']}")
        assert deleted.status_code == status.HTTP_204_NO_CONTENT
        remaining = [e["event_code"] for e in client.get("/api/events").data]
        assert remaining == ["EVT-1"]

    def test_admin_can_add_seats_and_invalid_seat_counts_fail(self, admin_user):
        client = _auth_client(admin_user)
        future_dt = (timezone.now() + timedelta(days=8)).isoformat()
        ev = client.post(
            "/api/events",
            {
                "event_code": "SEAT-01",
                "name": "Seat Test Event",
                "venue": "Bengaluru",
                "category": "conference",
                "date_time": future_dt,
                "ticket_price": "999.00",
                "seats_available": 20,
            },
            format="json",
        ).data

        ok_res = client.post(f"/api/events/{ev['id']}/add-seats", {"seats": 50}, format="json")
        assert ok_res.status_code == status.HTTP_200_OK
        assert ok_res.data["seats_available"] == 70

        for bad_seats in [0, -5, 2.5, "ten", True, None]:
            bad_res = client.post(f"/api/events/{ev['id']}/add-seats", {"seats": bad_seats}, format="json")
            assert bad_res.status_code == status.HTTP_400_BAD_REQUEST
