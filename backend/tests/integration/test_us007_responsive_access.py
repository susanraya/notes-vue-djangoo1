"""Integration tests for US-007: Use the app in a desktop or mobile browser."""

import pytest
from django.test import Client


@pytest.mark.django_db
def test_tc035_health_check_succeeds_with_no_authentication(client: Client) -> None:
    """TC-035: Backend health check succeeds with no authentication."""
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
