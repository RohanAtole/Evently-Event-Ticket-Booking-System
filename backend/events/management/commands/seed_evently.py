from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from bookings.models import Booking
from events.models import Category, Event

User = get_user_model()

SEED_CATEGORIES = [
    ("Conference", "Developer summits, founder roundtables, and tech leadership talks."),
    ("Concert", "Live acoustic evenings, indie tours, and open-air music festivals."),
    ("Sports", "Stadium fixtures, endurance races, and fitness expos."),
    ("Theatre", "Stage productions, contemporary plays, and performing arts."),
    ("Workshop", "Hands-on design studios, coding bootcamps, and creative labs."),
    ("Festival", "Cultural fairs, culinary pop-ups, and weekend community gatherings."),
]


SEED_EVENTS = [
    {
        "event_code": "PTS-2026",
        "name": "Pune Tech Summit 2026",
        "venue": "JW Marriott Convention, Pune",
        "category": "conference",
        "days_ahead": 14,
        "ticket_price": Decimal("499.00"),
        "seats_available": 180,
        "is_featured": True,
        "description": "A full-day conference bringing together product builders, engineering leaders, and AI researchers across Western India.",
        "image_url": "",
    },
    {
        "event_code": "LMF-2026",
        "name": "Live Music Festival",
        "venue": "Mahalaxmi Lawns, Mumbai",
        "category": "concert",
        "days_ahead": 21,
        "ticket_price": Decimal("799.00"),
        "seats_available": 320,
        "is_featured": True,
        "description": "An open-air evening of indie bands, acoustic ensembles, and curated artisanal food stalls under the Mumbai skyline.",
        "image_url": "",
    },
    {
        "event_code": "SCI-2026",
        "name": "Startup Connect India",
        "venue": "The Mills Courtyard, Pune",
        "category": "conference",
        "days_ahead": 28,
        "ticket_price": Decimal("999.00"),
        "seats_available": 95,
        "is_featured": False,
        "description": "Founders, venture investors, and operators gather for live pitch clinics and curated roundtable networking.",
        "image_url": "",
    },
    {
        "event_code": "SFE-2026",
        "name": "Sports & Fitness Expo",
        "venue": "Kanteerava Stadium, Bengaluru",
        "category": "sports",
        "days_ahead": 35,
        "ticket_price": Decimal("349.00"),
        "seats_available": 240,
        "is_featured": False,
        "description": "High-energy endurance challenges, athlete meet-and-greets, and sports recovery showcases.",
        "image_url": "",
    },
    {
        "event_code": "MTN-2026",
        "name": "Midnight Theatre Night",
        "venue": "Bal Gandharva Rang Mandir, Pune",
        "category": "theatre",
        "days_ahead": 42,
        "ticket_price": Decimal("650.00"),
        "seats_available": 60,
        "is_featured": False,
        "description": "An intimate contemporary stage production followed by a live Q&A with the cast and playwright.",
        "image_url": "",
    },
    {
        "event_code": "CDW-2026",
        "name": "Creative Design Workshop",
        "venue": "Indiranagar Studio, Bengaluru",
        "category": "workshop",
        "days_ahead": 49,
        "ticket_price": Decimal("450.00"),
        "seats_available": 0,
        "is_featured": False,
        "description": "Hands-on typography, editorial grid systems, and interactive prototyping workshop (sold-out showcase).",
        "image_url": "",
    },
]


class Command(BaseCommand):
    help = "Seed SQLite database with Evently demo users, curated events, and sample bookings."

    def handle(self, *args, **options):
        admin_user, created_admin = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@evently.in",
                "first_name": "Rohan",
                "last_name": "Kulkarni",
                "is_staff": True,
                "is_superuser": True,
            },
        )
        if created_admin:
            admin_user.set_password("Admin@123")
            admin_user.save()

        customer_user, created_cust = User.objects.get_or_create(
            username="ananya",
            defaults={
                "email": "ananya@evently.in",
                "first_name": "Ananya",
                "last_name": "Deshmukh",
                "is_staff": False,
            },
        )
        if created_cust:
            customer_user.set_password("Customer@123")
            customer_user.save()

        for cat_name, cat_desc in SEED_CATEGORIES:
            Category.objects.get_or_create(
                name=cat_name,
                defaults={"description": cat_desc, "is_active": True},
            )

        now = timezone.now()
        created_events = []
        for item in SEED_EVENTS:
            ev, _ = Event.objects.get_or_create(
                event_code=item["event_code"],
                defaults={
                    "name": item["name"],
                    "venue": item["venue"],
                    "category": item["category"],
                    "date_time": now + timedelta(days=item["days_ahead"]),
                    "ticket_price": item["ticket_price"],
                    "seats_available": item["seats_available"],
                    "is_featured": item["is_featured"],
                    "description": item["description"],
                    "image_url": item["image_url"],
                },
            )
            created_events.append(ev)

        if not Booking.objects.filter(user=customer_user).exists() and created_events:
            pts = created_events[0]
            Booking.objects.create(
                user=customer_user,
                event=pts,
                tickets=2,
                total_price=pts.ticket_price * 2,
                status=Booking.STATUS_CONFIRMED,
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Seeded Evently demo accounts (admin / Admin@123, ananya / Customer@123) and curated events."
            )
        )
