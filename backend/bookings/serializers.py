from django.utils import timezone
from rest_framework import serializers

from events.models import Event
from events.serializers import StrictPositiveIntField

from .models import Booking


class BookTicketsSerializer(serializers.Serializer):
    """Validates ticket count for booking an event."""

    tickets = StrictPositiveIntField(min_value=1)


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
    """Serializes booking records with event details and cancellability flag."""

    event = BookingEventSummarySerializer(read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    can_cancel = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = (
            "id",
            "booking_reference",
            "user",
            "username",
            "event",
            "tickets",
            "total_price",
            "booked_at",
            "status",
            "can_cancel",
        )
        read_only_fields = fields

    def get_can_cancel(self, obj):
        return (
            obj.status == Booking.STATUS_CONFIRMED
            and obj.event.date_time > timezone.now()
        )
