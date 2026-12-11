from django.urls import re_path

from bookings.views import BookEventView

from .views import (
    AddSeatsView,
    EventAnalyticsView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)

urlpatterns = [
    re_path(r"^$", EventListCreateView.as_view(), name="event-list-create"),
    re_path(r"^search/?$", EventSearchView.as_view(), name="event-search"),
    re_path(r"^analytics/?$", EventAnalyticsView.as_view(), name="event-analytics"),
    re_path(r"^(?P<pk>\d+)/?$", EventDetailView.as_view(), name="event-detail"),
    re_path(r"^(?P<pk>\d+)/add-seats/?$", AddSeatsView.as_view(), name="event-add-seats"),
    re_path(r"^(?P<pk>\d+)/book/?$", BookEventView.as_view(), name="event-book"),
]
