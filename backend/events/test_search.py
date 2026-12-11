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


@pytest.fixture
def customer_client(db):
    user = User.objects.create_user(
        username="search_user",
        email="search@evently.in",
        password="UserPass123!",
    )
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def sample_events(db):
    now = timezone.now()
    Event.objects.create(
        event_code="PAST-99",
        name="Past Tech Expo",
        venue="Pune Hall",
        category="conference",
        date_time=now - timedelta(days=3),
        ticket_price=Decimal("300.00"),
        seats_available=50,
    )
    Event.objects.create(
        event_code="PTS-2026",
        name="Pune Tech Summit 2026",
        venue="JW Marriott Convention, Pune",
        category="conference",
        date_time=now + timedelta(days=10),
        ticket_price=Decimal("499.00"),
        seats_available=120,
    )
    Event.objects.create(
        event_code="LMF-2026",
        name="Live Music Festival",
        venue="Mahalaxmi Lawns, Mumbai",
        category="concert",
        date_time=now + timedelta(days=20),
        ticket_price=Decimal("799.00"),
        seats_available=300,
    )
    Event.objects.create(
        event_code="SFE-2026",
        name="Sports & Fitness Expo",
        venue="Kanteerava Stadium, Bengaluru",
        category="sports",
        date_time=now + timedelta(days=35),
        ticket_price=Decimal("199.00"),
        seats_available=200,
    )
    Event.objects.create(
        event_code="THR-2026",
        name="Midnight Theatre Night",
        venue="Bal Gandharva, Pune",
        category="theatre",
        date_time=now + timedelta(days=15),
        ticket_price=Decimal("1200.00"),
        seats_available=80,
    )


@pytest.mark.django_db
class TestEventSearchAPI:
    """TDD suite for GET /api/events/search."""

    def test_search_requires_authentication(self):
        client = APIClient()
        res = client.get("/api/events/search?name=Pune")
        assert res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_search_by_name_and_excludes_past_events(self, customer_client, sample_events):
        res = customer_client.get("/api/events/search?name=tech")
        assert res.status_code == status.HTTP_200_OK
        codes = [e["event_code"] for e in res.data]
        assert codes == ["PTS-2026"]

    def test_search_by_venue_and_category(self, customer_client, sample_events):
        by_venue = customer_client.get("/api/events/search?venue=pune")
        assert by_venue.status_code == status.HTTP_200_OK
        assert {e["event_code"] for e in by_venue.data} == {"PTS-2026", "THR-2026"}

        by_cat = customer_client.get("/api/events/search?category=concert")
        assert by_cat.status_code == status.HTTP_200_OK
        assert [e["event_code"] for e in by_cat.data] == ["LMF-2026"]

    def test_search_by_price_range(self, customer_client, sample_events):
        res = customer_client.get("/api/events/search?min_price=400&max_price=900")
        assert res.status_code == status.HTTP_200_OK
        assert [e["event_code"] for e in res.data] == ["PTS-2026", "LMF-2026"]

    def test_search_by_date_range(self, customer_client, sample_events):
        now = timezone.now()
        start = (now + timedelta(days=12)).date().isoformat()
        end = (now + timedelta(days=25)).date().isoformat()
        res = customer_client.get(f"/api/events/search?start_date={start}&end_date={end}")
        assert res.status_code == status.HTTP_200_OK
        assert [e["event_code"] for e in res.data] == ["THR-2026", "LMF-2026"]

    def test_search_rejects_invalid_price_or_date(self, customer_client, sample_events):
        bad_price = customer_client.get("/api/events/search?min_price=abc")
        assert bad_price.status_code == status.HTTP_400_BAD_REQUEST

        bad_date = customer_client.get("/api/events/search?start_date=not-a-date")
        assert bad_date.status_code == status.HTTP_400_BAD_REQUEST
