from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from events.models import Event

from .models import Booking


def create_booking(user, event_id, tickets):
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
        )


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
