from django.urls import re_path

from .views import CategoryDetailView, CategoryListCreateView

urlpatterns = [
    re_path(r"^$", CategoryListCreateView.as_view(), name="category-list-create"),
    re_path(r"^(?P<pk>\d+)/?$", CategoryDetailView.as_view(), name="category-detail"),
]
