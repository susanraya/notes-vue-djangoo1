# Traceability Matrix

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start legend -->
Built from recorded links, not written by a model: requirement key → plan item (`source_stable_key`) → development ticket (`stable_key`) → the ticket's test steps → the last live deployment that started after the work finished. **AC tests** counts the story's acceptance criteria that have a test case, and those whose test cases all passed in the latest finished E2E run. **Tests** counts the tests written for the story, and **Result** how many last passed, how many failed and when, as of this page's generation; the Documentation tab shows them live.
<!-- sdlc:auto:end legend -->

<!-- sdlc:auto:start matrix -->
| Requirement | Epic | Title | Plan items | Sprint | Design | Code | Commits | Ticket | Test step | Tests | Result | AC tests | Deployed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| US-001 | EPIC-001 | Create a new plain-text note | US-001, US-001-T1, US-001-T2, US-001-T3 | 1 | note, spa | backend/app/urls.py, backend/tests/integration/test_us001_note_creation.py, frontend/playwright.config.ts, frontend/src/api/openapi.json, frontend/src/api/schema.ts +9 more | 0dd8625 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | 5e9de18cca59 |
| US-002 | EPIC-001 | Edit the text of an existing note | US-002 | 1 | note, spa | backend/tests/integration/test_us002_note_edit.py, frontend/src/screens/NoteDetail.test.ts, frontend/src/screens/NoteDetail.vue | 9b7a499 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | 5e9de18cca59 |
| US-003 | EPIC-002 | Delete a note | US-003 | 1 | note, spa | frontend/src/screens/NoteDetail.test.ts, frontend/src/screens/NoteDetail.vue, frontend/src/screens/Notes.test.ts | ef8a487 | delivered | skipped | 0 | No tests | 0/2 tested · 0/2 passing | 5e9de18cca59 |
| US-004 | EPIC-003 | View all notes newest first with title and snippet | US-004, US-004-T1, US-004-T2, US-004-T3 | 2 | note, spa | backend/tests/integration/test_us004_notes_list.py, frontend/src/lib/notes.ts, frontend/src/screens/Notes.test.ts, frontend/src/screens/Notes.vue | 67ddb6a | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | 5e9de18cca59 |
| US-005 | EPIC-004 | Filter the note list by searching text | US-005 | 2 | note, spa | backend/tests/integration/test_us005_search_filter.py, frontend/src/screens/Notes.test.ts | 6324e58 | delivered | succeeded | 0 | No tests | 0/4 tested · 0/4 passing | 5e9de18cca59 |
| US-006 | EPIC-005 | Notes survive a browser reload | US-006 | 1 | note, spa | backend/tests/integration/test_us006_notes_persist_reload.py, frontend/src/lib/dbg.test.ts, frontend/src/lib/dbg2.test.ts, frontend/src/lib/dbg3.test.ts, frontend/src/lib/storage.test.ts +5 more | df95a9b | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | 5e9de18cca59 |
| US-007 | EPIC-006 | Use the app in a desktop or mobile browser | US-007 | 2 | note, spa | backend/tests/integration/test_us007_responsive_access.py, frontend/src/screens/NoteDetail.test.ts, frontend/src/screens/Notes.test.ts, frontend/src/screens/Notes.vue | 17d4b93 | delivered | succeeded | 0 | No tests | 0/3 tested · 0/3 passing | 5e9de18cca59 |
<!-- sdlc:auto:end matrix -->
