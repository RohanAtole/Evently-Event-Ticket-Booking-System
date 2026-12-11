from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Event
from .serializers import AddSeatsSerializer, EventSerializer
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
