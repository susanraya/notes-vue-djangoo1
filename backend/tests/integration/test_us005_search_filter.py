"""Integration tests for US-005: Filter the note list by searching text.

All of this story's acceptance criteria (AC-013..AC-016) are implemented
entirely on the device: there are no note-related endpoints to exercise.
The only backend surface relevant to this story is the health check, which
confirms the service the app otherwise does not depend on for this feature
is operational.
"""

import pytest
from django.test import Client


@pytest.mark.django_db
def test_tc027_backend_health_check_succeeds(client: Client) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
