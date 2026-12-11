from datetime import datetime, time
from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework.exceptions import ValidationError

from .models import Event


def _parse_decimal_param(params, key):
    raw = params.get(key)
    if raw in (None, ""):
        return None
    try:
        value = Decimal(raw)
    except (InvalidOperation, ValueError):
        raise ValidationError({key: f"Invalid numeric value for '{key}'."})
    if value < 0:
        raise ValidationError({key: f"'{key}' must be non-negative."})
    return value


def _parse_date_boundary(params, keys, end_of_day=False):
    raw = None
    used_key = None
    for key in keys:
        if params.get(key) not in (None, ""):
            raw = params.get(key)
            used_key = key
            break
    if raw is None:
        return None

    dt = parse_datetime(raw)
    if dt is None:
        parsed_date = parse_date(raw)
        if parsed_date is None:
            raise ValidationError({used_key: f"Invalid date format for '{used_key}'. Use YYYY-MM-DD."})
        boundary_time = time.max if end_of_day else time.min
        dt = datetime.combine(parsed_date, boundary_time)

    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.get_current_timezone())
    return dt


def filter_events(params, include_past=False):
    """Filter upcoming events by name, venue, category, date range, and price range."""

    queryset = Event.objects.all()
    if not include_past:
        queryset = queryset.filter(date_time__gt=timezone.now())

    q = (params.get("q") or "").strip()
    if q:
        queryset = queryset.filter(
            Q(name__icontains=q) | Q(venue__icontains=q) | Q(event_code__icontains=q)
        )

    name = (params.get("name") or "").strip()
    if name:
        queryset = queryset.filter(name__icontains=name)

    venue = (params.get("venue") or "").strip()
    if venue:
        queryset = queryset.filter(venue__icontains=venue)

    category = (params.get("category") or "").strip()
    if category and category.lower() != "all":
        queryset = queryset.filter(category__iexact=category)

    start_dt = _parse_date_boundary(params, ("start_date", "date_from"), end_of_day=False)
    if start_dt is not None:
        queryset = queryset.filter(date_time__gte=start_dt)

    end_dt = _parse_date_boundary(params, ("end_date", "date_to"), end_of_day=True)
    if end_dt is not None:
        queryset = queryset.filter(date_time__lte=end_dt)

    min_price = _parse_decimal_param(params, "min_price")
    if min_price is not None:
        queryset = queryset.filter(ticket_price__gte=min_price)

    max_price = _parse_decimal_param(params, "max_price")
    if max_price is not None:
        queryset = queryset.filter(ticket_price__lte=max_price)

    return queryset
