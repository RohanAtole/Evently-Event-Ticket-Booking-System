from django.urls import re_path

from .views import (
    AdminAllBookingsView,
    CancelBookingView,
    CheckInBookingView,
    MyBookingsView,
)

urlpatterns = [
    re_path(r"^me/?$", MyBookingsView.as_view(), name="my-bookings"),
    re_path(r"^all/?$", AdminAllBookingsView.as_view(), name="admin-all-bookings"),
    re_path(r"^check-in/?$", CheckInBookingView.as_view(), name="check-in-booking"),
    re_path(r"^(?P<pk>\d+)/cancel/?$", CancelBookingView.as_view(), name="cancel-booking"),
]
