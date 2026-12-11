from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("booking_reference", "user", "event", "tickets", "total_price", "status", "booked_at")
    list_filter = ("status",)
    search_fields = ("booking_reference", "user__username", "event__name", "event__event_code")
