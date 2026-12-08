"""Integration tests for US-001: Create a new plain-text note."""

import pytest
from django.test import Client


@pytest.mark.django_db
def test_tc010_backend_service_is_reachable_before_note_creation(client: Client) -> None:
    """TC-010: the backend reports healthy, confirming it can support the notes app."""
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json().get("status") == "healthy"
