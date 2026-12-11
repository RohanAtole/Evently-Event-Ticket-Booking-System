from decimal import Decimal
from rest_framework import serializers

from .models import Event


class StrictPositiveIntField(serializers.IntegerField):
    """Integer field that strictly rejects booleans and fractional floats."""

    def to_internal_value(self, data):
        if isinstance(data, bool) or isinstance(data, float):
            raise serializers.ValidationError("Must be a whole number.")
        if isinstance(data, str) and "." in data:
            raise serializers.ValidationError("Must be a whole number.")
        return super().to_internal_value(data)


class EventSerializer(serializers.ModelSerializer):
    """Validates and serializes Event records."""

    seats_available = StrictPositiveIntField(min_value=0)
    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
    )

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
            "seats_available",
            "description",
            "image_url",
            "is_featured",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "created_at", "updated_at")
        extra_kwargs = {
            # Disable default UniqueValidator so our case-insensitive validator runs cleanly.
            "event_code": {"validators": []},
        }

    def validate_event_code(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Event code cannot be blank.")
        qs = Event.objects.filter(event_code__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                f"An event with code '{cleaned}' already exists."
            )
        return cleaned

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Event name cannot be blank.")
        return cleaned

    def validate_venue(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Venue cannot be blank.")
        return cleaned

    def validate_category(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Category cannot be blank.")
        return cleaned


class AddSeatsSerializer(serializers.Serializer):
    """Validates admin seat additions."""

    seats = StrictPositiveIntField(min_value=1)
