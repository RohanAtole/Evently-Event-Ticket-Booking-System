from django.urls import re_path

from .views import CancelBookingView, MyBookingsView

urlpatterns = [
    re_path(r"^me/?$", MyBookingsView.as_view(), name="my-bookings"),
    re_path(r"^(?P<pk>\d+)/cancel/?$", CancelBookingView.as_view(), name="cancel-booking"),
]
