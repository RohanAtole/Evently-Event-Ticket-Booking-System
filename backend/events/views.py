from decimal import Decimal

from django.db import transaction
from django.db.models import F, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.models import Booking

from .models import Category, Event
from .serializers import AddSeatsSerializer, CategorySerializer, EventSerializer
from .services import filter_events


class EventListCreateView(APIView):
    """List upcoming events (authenticated) or create a new event (admin only)."""

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request):
        include_past = request.query_params.get("include_past", "").lower() == "true"
        queryset = Event.objects.all()
        if not (include_past and request.user.is_staff):
            queryset = queryset.filter(date_time__gt=timezone.now())
        serializer = EventSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = serializer.save()
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventDetailView(APIView):
    """Retrieve (authenticated), update, or delete an event (admin only)."""

    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH", "DELETE"):
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request, pk):
        event = get_object_or_404(Event, pk=pk)
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)

    def put(self, request, pk):
        event = get_object_or_404(Event, pk=pk)
        serializer = EventSerializer(event, data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(EventSerializer(updated).data, status=status.HTTP_200_OK)

    def patch(self, request, pk):
        event = get_object_or_404(Event, pk=pk)
        serializer = EventSerializer(event, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(EventSerializer(updated).data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        event = get_object_or_404(Event, pk=pk)
        event.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventSearchView(APIView):
    """Search upcoming events by name, venue, category, date range, and price range."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        include_past = (
            request.query_params.get("include_past", "").lower() == "true"
            and request.user.is_staff
        )
        queryset = filter_events(request.query_params, include_past=include_past)
        return Response(EventSerializer(queryset, many=True).data, status=status.HTTP_200_OK)


class AddSeatsView(APIView):
    """Add seats to an existing event atomically (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request, pk):
        serializer = AddSeatsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        seats_to_add = serializer.validated_data["seats"]

        with transaction.atomic():
            event = get_object_or_404(Event.objects.select_for_update(), pk=pk)
            Event.objects.filter(pk=event.pk).update(
                seats_available=F("seats_available") + seats_to_add
            )
            event.refresh_from_db()

        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)


class EventAnalyticsView(APIView):
    """Return platform-wide revenue, category, and per-event sales analytics (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        confirmed = Booking.objects.filter(status=Booking.STATUS_CONFIRMED).select_related("event")
        totals = confirmed.aggregate(
            tickets_sold=Sum("tickets"),
            revenue=Sum("total_price"),
        )
        by_category_map = {}
        by_event_map = {}

        for event in Event.objects.all():
            cat_key = (event.category or "other").lower()
            if cat_key not in by_category_map:
                by_category_map[cat_key] = {
                    "category": cat_key,
                    "events_count": 0,
                    "tickets_sold": 0,
                    "revenue": Decimal("0.00"),
                }
            by_category_map[cat_key]["events_count"] += 1
            by_event_map[event.id] = {
                "id": event.id,
                "event_code": event.event_code,
                "name": event.name,
                "category": cat_key,
                "seats_available": event.seats_available,
                "tickets_sold": 0,
                "revenue": Decimal("0.00"),
            }

        for b in confirmed:
            cat_key = (b.event.category or "other").lower()
            if cat_key in by_category_map:
                by_category_map[cat_key]["tickets_sold"] += b.tickets
                by_category_map[cat_key]["revenue"] += b.total_price
            if b.event_id in by_event_map:
                by_event_map[b.event_id]["tickets_sold"] += b.tickets
                by_event_map[b.event_id]["revenue"] += b.total_price

        return Response(
            {
                "total_events": Event.objects.count(),
                "total_seats_available": Event.objects.aggregate(s=Sum("seats_available"))["s"] or 0,
                "total_tickets_sold": totals["tickets_sold"] or 0,
                "total_revenue": f"{(totals['revenue'] or Decimal('0.00')):.2f}",
                "confirmed_bookings": confirmed.count(),
                "cancelled_bookings": Booking.objects.filter(status=Booking.STATUS_CANCELLED).count(),
                "checked_in_count": confirmed.filter(checked_in=True).count(),
                "by_category": [
                    {**item, "revenue": f"{item['revenue']:.2f}"}
                    for item in sorted(by_category_map.values(), key=lambda x: x["revenue"], reverse=True)
                ],
                "by_event": [
                    {**item, "revenue": f"{item['revenue']:.2f}"}
                    for item in sorted(by_event_map.values(), key=lambda x: x["revenue"], reverse=True)
                ],
            },
            status=status.HTTP_200_OK,
        )


class CategoryListCreateView(APIView):
    """List event categories (authenticated) or create a category (admin only)."""

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsAdminUser()]
        return [IsAuthenticated()]

    def get(self, request):
        categories = Category.objects.all()
        return Response(CategorySerializer(categories, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = CategorySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cat = serializer.save()
        return Response(CategorySerializer(cat).data, status=status.HTTP_201_CREATED)


class CategoryDetailView(APIView):
    """Update or delete an event category (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminUser]

    def put(self, request, pk):
        cat = get_object_or_404(Category, pk=pk)
        serializer = CategorySerializer(cat, data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(CategorySerializer(updated).data, status=status.HTTP_200_OK)

    def delete(self, request, pk):
        cat = get_object_or_404(Category, pk=pk)
        cat.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
