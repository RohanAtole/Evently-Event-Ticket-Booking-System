import base64
import hashlib
import hmac
import json
import urllib.error
import urllib.request
import uuid

from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from events.models import Event

from .models import Booking


def create_booking(user, event_id, tickets, payment_order_id="", payment_id=""):
    """Atomically reserve seats and record a confirmed booking."""

    with transaction.atomic():
        event = get_object_or_404(Event.objects.select_for_update(), pk=event_id)

        if event.date_time <= timezone.now():
            raise ValidationError({"detail": "Past or started events cannot be booked."})

        if tickets > event.seats_available:
            raise ValidationError(
                {"tickets": f"Only {event.seats_available} seats available for this event."}
            )

        Event.objects.filter(pk=event.pk).update(
            seats_available=F("seats_available") - tickets
        )
        total_price = event.ticket_price * tickets

        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            total_price=total_price,
            status=Booking.STATUS_CONFIRMED,
            payment_order_id=payment_order_id,
            payment_id=payment_id,
        )


def create_razorpay_order(amount_paise, currency="INR", receipt=""):
    """Create a Razorpay Order using server-side credentials."""

    key_id = getattr(settings, "RAZORPAY_KEY_ID", "")
    key_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")
    if not key_id or not key_secret:
        raise ValidationError({"detail": "Razorpay keys are not configured on the server."})

    payload = json.dumps(
        {
            "amount": int(amount_paise),
            "currency": currency,
            "receipt": receipt or f"rcpt_{uuid.uuid4().hex[:10]}",
        }
    ).encode("utf-8")

    token = base64.b64encode(f"{key_id}:{key_secret}".encode("utf-8")).decode("ascii")
    req = urllib.request.Request(
        "https://api.razorpay.com/v1/orders",
        data=payload,
        headers={
            "Authorization": f"Basic {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="ignore")
        raise ValidationError({"detail": f"Razorpay order creation failed: {body}"})
    except urllib.error.URLError as exc:
        raise ValidationError({"detail": f"Could not reach Razorpay API: {exc.reason}"})


def prepare_payment_order(event_id, tickets):
    """Validate event availability and initialize a Razorpay Order."""

    event = get_object_or_404(Event, pk=event_id)
    if event.date_time <= timezone.now():
        raise ValidationError({"detail": "Past or started events cannot be booked."})
    if tickets > event.seats_available:
        raise ValidationError(
            {"tickets": f"Only {event.seats_available} seats available for this event."}
        )

    amount_paise = int(event.ticket_price * tickets * 100)
    if amount_paise < 100:
        raise ValidationError({"detail": "Minimum payable amount for Razorpay is ₹1.00."})

    order = create_razorpay_order(
        amount_paise=amount_paise,
        currency="INR",
        receipt=f"evt_{event.id}_{uuid.uuid4().hex[:8]}",
    )
    return {
        "order_id": order["id"],
        "amount": order["amount"],
        "currency": order.get("currency", "INR"),
        "key_id": getattr(settings, "RAZORPAY_KEY_ID", ""),
        "event_name": event.name,
    }


def verify_razorpay_signature(order_id, payment_id, signature):
    """Verify Razorpay Checkout HMAC-SHA256 signature using server secret."""

    key_secret = getattr(settings, "RAZORPAY_KEY_SECRET", "")
    if not key_secret:
        raise ValidationError({"detail": "Razorpay secret is not configured on the server."})

    message = f"{order_id}|{payment_id}".encode("utf-8")
    expected = hmac.new(key_secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, (signature or "").strip()):
        raise ValidationError({"detail": "Invalid payment signature. Booking rejected."})


def cancel_booking(user, booking_id):
    """Atomically cancel a user's upcoming booking and restore seats."""

    with transaction.atomic():
        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("event"),
            pk=booking_id,
        )

        if booking.user_id != user.id:
            raise PermissionDenied("You can only cancel your own bookings.")

        if booking.status == Booking.STATUS_CANCELLED:
            raise ValidationError({"detail": "This booking has already been cancelled."})

        if booking.event.date_time <= timezone.now():
            raise ValidationError(
                {"detail": "Bookings cannot be cancelled after the event has started."}
            )

        booking.status = Booking.STATUS_CANCELLED
        booking.save(update_fields=["status"])

        Event.objects.select_for_update().filter(pk=booking.event_id).update(
            seats_available=F("seats_available") + booking.tickets
        )
        booking.event.refresh_from_db()
        return booking


def check_in_booking(booking_reference):
    """Verify a confirmed booking reference at the event gate and mark it checked in."""

    ref = (booking_reference or "").strip().upper()
    if not ref:
        raise ValidationError({"booking_reference": "Booking reference is required."})

    with transaction.atomic():
        booking = get_object_or_404(
            Booking.objects.select_for_update().select_related("event", "user"),
            booking_reference__iexact=ref,
        )

        if booking.status == Booking.STATUS_CANCELLED:
            raise ValidationError({"detail": "Cancelled bookings cannot be checked in."})

        if booking.checked_in:
            raise ValidationError({"detail": "This ticket has already been checked in."})

        booking.checked_in = True
        booking.checked_in_at = timezone.now()
        booking.save(update_fields=["checked_in", "checked_in_at"])
        return booking
