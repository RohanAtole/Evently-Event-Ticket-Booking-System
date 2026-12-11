from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from bookings.models import Booking
from events.models import Event

User = get_user_model()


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
        "image_url": "https://lh3.googleusercontent.com/aida/ALJJyrBHucC4gmBZu2ECY4C9hVGzCJ-k6F7hELDmGxF1x9eKietE3MbvkYxRJPW0YrvvxBbpeAizRvIyjYd8EMUXhOugS_BwUwLw_frvIxn6mTcw-qZQw5xZxfUBRQtRcsaxvX1V9TZ9nsWYKIN4pbudmFCCREIGuHKqJ3jMgOAVLyiLvYTQhkPP7gx4rp9gBVs6ZmleLKCd6eq566DSN0VJhrUZQMBsFO41XnVUW9lOwNVYD5W8-OF7BEkCxtiN",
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
        "image_url": "https://lh3.googleusercontent.com/aida/ALJJyrDBYLRU8lHcuZM5d1iv2DKKpDntpSO5Ei-XMV4OpTWzTptwAdTDxYc14MGgXhVvsq87IcAYC73SHXCUH-JeWpvtjcRiVVW3bHpnAO6BLBYiywpXOpTX3Nh6ttRevx719Uy93Ilmrycl0ry8yP_lAJpxrWsbD_gqECEyiaht7N3y6D7lOS1G8ZM0xz97llMg2ZMTv8uZj4T4KZW-dsmZIqm-wH_WEZJRF4tJihJQkMp-BShQWG-GgDNB_RuU8k4",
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
        "image_url": "https://lh3.googleusercontent.com/aida/ALJJyrADKFY-QTlThzY7XgT8OTNHIGoCrbGYYUuixKjNbIq0VhYlzkM7rajGo4lnmnXYNVKqSskCv5q6XHxz_TBACc7GiImKI5tQn2oDdomBfOIOmyd9AJUFI8I8nvzwImFsDi27ouMcaJ_haIqVI8h6gg2xxc0LUb2Y8J6UGq_qyAJFBlQx3mtuj_7tkBfIsYxnAiADvnQP3GqvEJwhYWpUheGJHJhOz-B2ar4iqb7XvIa7j8Xpb-Ig5vKGxXYK3wQ1",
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
        "image_url": "https://lh3.googleusercontent.com/aida/ALJJyrDlb1zfCrrw2Ng9SIs1rl_CzIAR2Bmr7I-Z4KQfy6XcpYWkqOE4SFpxnA5A2Ju0nBakTZnh5TWyUgmaO5NfNjGCjvP5Kb55rSNM_wjMLWqwGLJt16pCQQX6lO9Ngex4fyEv3Uu99XZ9Cwaci_gQuJgsOvlHx3OakLKbf37DEegIqVQEGQDY_m2kxN4ld_UbR7mcRFO6qWyFe6FFlL22csZ27Gi_aMcoNqFFP-RNBYYqYSthejRKcZpSHZpB",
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
        "image_url": "https://lh3.googleusercontent.com/aida/ALJJyrBGxIlGyOflQ0xfidY2kc4WPhCUFQU135SFtS550uArlmJeLSGujedAWJQjWWFPARnoxaMOarvOFav3jIzsws89yYcZChVizo8SpR_noJZjIc_wRcFTbO1qqKHaTYDMBfkh2E-0vCtpRariOMgbeZhtKNw1Bb_JH2L-v9yqypJVf20k-AQ6lSAsQNVdOLhkyQ52-gy5PweaaXkxwFdqJ9uIDDtYvGclMvhMWheyOaDYLxORAUYs_dQxWEYLKwi1",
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
        "image_url": "https://lh3.googleusercontent.com/aida/ALJJyrAGDfs_ukSzqbPo3ly09UC5vbD58R9ABtPzAErcntGHcrFLfd4ZusfgC6DJBhP2Fze4OEGMg6_wbc-G-WaKuAr2-LG-1Xk76zXGHVzKo3bNE0KnA3wfSSqdlCUrapAyHDlztB1evVQ8Sv-PuO-_QXdLmb3IS97jpzEJ2zrkhQoMVoD6H_dJiIZI9Lj7ixakiE80fJwVmq7hLDfXqX5jDDx7MeoHp7AZtdrSyEukUUqmXBUrSus35O59W0DRheL6Mw",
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
