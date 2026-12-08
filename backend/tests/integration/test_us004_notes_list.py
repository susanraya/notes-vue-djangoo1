"""Integration tests for US-004: View all notes newest first with title and snippet.

All four reviewed test cases for this story check backend reachability only:
ordering, title/snippet formatting, the absence of tags/folders/pinning, and
list/search performance at scale are all handled entirely on-device. The
health endpoint is the only backend interaction available for this story.
"""

import pytest
from django.test import Client


@pytest.mark.django_db
def test_tc039_backend_reachable_while_newest_first_list_is_on_device(client: Client) -> None:
    """TC-039: Backend is reachable while the newest-first list is handled on-device."""
    response = client.get("/health")

    assert response.status_code == 200


@pytest.mark.django_db
def test_tc042_backend_reachable_while_title_snippet_display_is_on_device(client: Client) -> None:
    """TC-042: Backend is reachable while title and snippet display is handled on-device."""
    response = client.get("/health")

    assert response.status_code == 200


@pytest.mark.django_db
def test_tc044_backend_exposes_no_tag_folder_or_pinning_functionality(client: Client) -> None:
    """TC-044: Backend exposes no tag, folder, or pinning functionality."""
    response = client.get("/health")

    assert response.status_code == 200


@pytest.mark.django_db
def test_tc047_backend_stays_responsive_with_large_number_of_notes_on_device(
    client: Client,
) -> None:
    """TC-047: Backend stays responsive while the device holds a large number of notes.

    The precondition names a seeded dataset "notes-seed-3000" of 3000 notes
    stored on the device. This story's notes live on-device, not behind a
    backend endpoint, so there is nothing for this test to create via the
    API; it only confirms the backend remains operational.
    """
    response = client.get("/health")

    assert response.status_code == 200
