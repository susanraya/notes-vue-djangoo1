"""The /api/health view: reports that the backend is up and able to serve the notes app.

Kept separate from app/api/api.py (the generated stub module for spec-declared
endpoints) so wiring the liveness check does not require touching the scaffolded
stub views.
"""

from django.http import HttpRequest, JsonResponse


def api_health(request: HttpRequest) -> JsonResponse:
    """GET: Reports the backend's health status so clients can confirm it is up."""
    return JsonResponse({"status": "healthy"})
