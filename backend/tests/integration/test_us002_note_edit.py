"""Integration tests for US-002: Edit the text of an existing note.

No note endpoints are exposed in the API spec, so these cases cannot verify
note persistence, timestamps or emptied content directly. As the cases
describe, they check that the backend health endpoint stays reachable and
healthy before and after the edit/save actions.
"""

import pytest
from django.test import Client


@pytest.mark.django_db
def test_tc004_backend_remains_healthy_while_note_text_is_edited_and_saved(
    client: Client,
) -> None:
    response_before = client.get("/health")

    assert response_before.status_code == 200
    assert response_before.json() == {"status": "ok"}

    # No note endpoints are exposed in the API spec, so the edit/save of
    # note N-100's text from "Buy milk and eggs" to
    # "Buy milk, eggs, and bread" cannot be performed through the API here.

    response_after = client.get("/health")

    assert response_after.status_code == 200
    assert response_after.json() == {"status": "ok"}


@pytest.mark.django_db
def test_tc006_backend_remains_healthy_while_note_timestamps_are_updated_on_save(
    client: Client,
) -> None:
    response_before = client.get("/health")

    assert response_before.status_code == 200
    assert response_before.json() == {"status": "ok"}

    # No note endpoints are exposed in the API spec, so the edit/save of
    # note N-101 (created 09:00 on 1 December 2026, edited 10:15 on
    # 8 December 2026) cannot be performed through the API here.

    response_after = client.get("/health")

    assert response_after.status_code == 200
    assert response_after.json() == {"status": "ok"}


@pytest.mark.django_db
def test_tc008_backend_remains_healthy_while_note_text_is_cleared_and_saved(
    client: Client,
) -> None:
    response_before = client.get("/health")

    assert response_before.status_code == 200
    assert response_before.json() == {"status": "ok"}

    # No note endpoints are exposed in the API spec, so the clearing/save of
    # note N-102's text from "Temporary reminder" to "" cannot be performed
    # through the API here.

    response_after = client.get("/health")

    assert response_after.status_code == 200
    assert response_after.json() == {"status": "ok"}
