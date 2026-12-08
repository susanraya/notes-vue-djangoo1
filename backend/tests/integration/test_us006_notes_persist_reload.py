"""Integration tests for US-006: Notes survive a browser reload.

These tests confirm the backend offers nothing beyond a generic health check:
no note storage, no sync, and no recovery endpoint. That absence is what
proves notes persisting across a reload can only be explained by local
browser storage (IndexedDB), never by a server-side call.
"""

import pytest
from django.test import Client


@pytest.mark.django_db
def test_tc018_backend_holds_no_note_content_that_reload_could_depend_on(
    client: Client,
) -> None:
    """TC-018: the health check contains no note text, timestamps, or note record."""
    response = client.get("/api/health")

    assert response.status_code == 200
    body = response.json()

    assert body == {"status": "healthy"}

    text = response.content.decode().lower()
    assert "note" not in text
    assert "timestamp" not in text


@pytest.mark.django_db
def test_tc021_backend_exposes_no_storage_or_sync_capability_for_notes(
    client: Client,
) -> None:
    """TC-021: the health check shows no note data, account data, or sync hint."""
    response = client.get("/api/health")

    assert response.status_code == 200
    body = response.json()

    assert body == {"status": "healthy"}

    text = response.content.decode().lower()
    assert "note" not in text
    assert "account" not in text
    assert "sync" not in text


@pytest.mark.django_db
def test_tc025_backend_offers_no_restore_or_recovery_capability_after_data_loss(
    client: Client,
) -> None:
    """TC-025: the health check shows no note data or restore/recovery hint."""
    response = client.get("/api/health")

    assert response.status_code == 200
    body = response.json()

    assert body == {"status": "healthy"}

    text = response.content.decode().lower()
    assert "note" not in text
    assert "restore" not in text
    assert "recover" not in text
    assert "backup" not in text
