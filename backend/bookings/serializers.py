from django.utils import timezone
from rest_framework import serializers

from events.models import Event
from events.serializers import StrictPositiveIntField

from .models import Booking


class BookTicketsSerializer(serializers.Serializer):
    """Validates ticket count for booking an event."""

    tickets = StrictPositiveIntField(min_value=1)


class CheckInSerializer(serializers.Serializer):
    """Validates gate QR/reference check-in input."""

    booking_reference = serializers.CharField(max_length=32)


class BookingEventSummarySerializer(serializers.ModelSerializer):
    """Compact event details nested inside booking responses."""

    class Meta:
        model = Event
        fields = (
            "id",
            "event_code",
            "name",
            "venue",
            "category",
            "date_time",
            "ticket_price",
            "image_url",
        )


class BookingSerializer(serializers.ModelSerializer):
    """Serializes booking records with event details, check-in status, and cancellability."""

    event = BookingEventSummarySerializer(read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_full_name = serializers.SerializerMethodField()
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = (
            "id",
            "booking_reference",
            "user",
            "username",
            "user_email",
            "user_full_name",
            "event",
            "tickets",
            "total_price",
            "booked_at",
            "status",
            "checked_in",
            "checked_in_at",
            "can_cancel",
        )
        read_only_fields = fields

    def get_user_full_name(self, obj):
        name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return name or obj.user.username

    def get_can_cancel(self, obj):
        return (
            obj.status == Booking.STATUS_CONFIRMED
            and obj.event.date_time > timezone.now()
        )
