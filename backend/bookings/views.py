from rest_framework import status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking
from .serializers import (
    BookingSerializer,
    BookTicketsSerializer,
    CheckInSerializer,
    CreatePaymentOrderSerializer,
    VerifyPaymentSerializer,
)
from .services import (
    cancel_booking,
    check_in_booking,
    create_booking,
    prepare_payment_order,
    verify_razorpay_signature,
)


class BookEventView(APIView):
    """Book tickets for a specific upcoming event."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        serializer = BookTicketsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = create_booking(
            user=request.user,
            event_id=pk,
            tickets=serializer.validated_data["tickets"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class CreatePaymentOrderView(APIView):
    """Create a Razorpay order for ticket checkout (returns public key_id only)."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CreatePaymentOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order_data = prepare_payment_order(
            event_id=serializer.validated_data["event_id"],
            tickets=serializer.validated_data["tickets"],
        )
        return Response(order_data, status=status.HTTP_200_OK)


class VerifyPaymentView(APIView):
    """Verify Razorpay payment signature and atomically issue a confirmed booking."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = VerifyPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        verify_razorpay_signature(
            order_id=data["razorpay_order_id"],
            payment_id=data["razorpay_payment_id"],
            signature=data["razorpay_signature"],
        )
        booking = create_booking(
            user=request.user,
            event_id=data["event_id"],
            tickets=data["tickets"],
            payment_order_id=data["razorpay_order_id"],
            payment_id=data["razorpay_payment_id"],
        )
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsView(APIView):
    """Return all bookings belonging to the logged-in user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = Booking.objects.filter(user=request.user).select_related("event", "user")
        return Response(BookingSerializer(bookings, many=True).data, status=status.HTTP_200_OK)


class CancelBookingView(APIView):
    """Cancel a booking owned by the logged-in user before event start."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        booking = cancel_booking(user=request.user, booking_id=pk)
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)


class AdminAllBookingsView(APIView):
    """Return all bookings across the platform (optional ?event_id= filter) for admin/operations."""

    permission_classes = [IsAuthenticated, IsAdminUser]

    def get(self, request):
        bookings = Booking.objects.all().select_related("event", "user")
        event_id = request.query_params.get("event_id")
        if event_id:
            bookings = bookings.filter(event_id=event_id)
        return Response(BookingSerializer(bookings, many=True).data, status=status.HTTP_200_OK)


class CheckInBookingView(APIView):
    """Verify and check in a ticket by booking_reference at the event gate (admin only)."""

    permission_classes = [IsAuthenticated, IsAdminUser]

    def post(self, request):
        serializer = CheckInSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking = check_in_booking(serializer.validated_data["booking_reference"])
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)
