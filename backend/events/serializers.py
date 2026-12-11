from decimal import Decimal
from django.utils.text import slugify
from rest_framework import serializers

from .models import Category, Event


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


class CategorySerializer(serializers.ModelSerializer):
    """Validates and serializes event categories with live event count."""

    event_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ("id", "name", "slug", "description", "is_active", "event_count", "created_at")
        read_only_fields = ("id", "slug", "event_count", "created_at")
        extra_kwargs = {"name": {"validators": []}}

    def get_event_count(self, obj):
        return Event.objects.filter(category__iexact=obj.slug).count() or Event.objects.filter(category__iexact=obj.name).count()

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Category name cannot be blank.")
        qs = Category.objects.filter(name__iexact=cleaned)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(f"Category '{cleaned}' already exists.")
        return cleaned

    def update(self, instance, validated_data):
        instance.name = validated_data.get("name", instance.name)
        instance.slug = slugify(instance.name)
        instance.description = validated_data.get("description", instance.description)
        instance.is_active = validated_data.get("is_active", instance.is_active)
        instance.save()
        return instance
