"""The application's URLs: one per path the approved API spec declares."""

from django.urls import path

from app.health import api_health

urlpatterns = [
    path("api/health", api_health),
]
