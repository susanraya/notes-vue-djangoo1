# Sprint Plan

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start sprints -->
## Sprint 1: Sprint 1

Stand up the on-device note storage layer and deliver create, edit, delete, and reload-persistence of notes

Capacity: 20 points · Committed: 19

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-001 | Story | Create a new plain-text note | 8 | frontend-agent | — |
| ↳ US-001-T1 | Task | Implement IndexedDB storage module for notes | — | frontend-agent | — |
| ↳ US-001-T2 | Task | Implement note creation UI with automatic timestamps | — | frontend-agent | — |
| ↳ US-001-T3 | Task | Enforce plain-text-only capture on input/paste | — | frontend-agent | — |
| US-002 | Story | Edit the text of an existing note | 5 | frontend-agent | US-001 |
| US-003 | Story | Delete a note | 3 | frontend-agent | US-001 |
| US-006 | Story | Notes survive a browser reload | 3 | frontend-agent | US-001 |

## Sprint 2: Sprint 2

Deliver the flat reverse-chronological list with title/snippet, live case-insensitive search, and a responsive layout across desktop and mobile

Capacity: 20 points · Committed: 18

| Key | Type | Title | Points | Role | Depends on |
|---|---|---|---|---|---|
| US-004 | Story | View all notes newest first with title and snippet | 8 | frontend-agent | US-001 |
| ↳ US-004-T1 | Task | Implement reverse-chronological note retrieval from IndexedDB | — | frontend-agent | — |
| ↳ US-004-T2 | Task | Implement virtualized list rendering | — | frontend-agent | — |
| ↳ US-004-T3 | Task | Implement title/snippet extraction and list item UI | — | frontend-agent | — |
| US-005 | Story | Filter the note list by searching text | 5 | frontend-agent | US-004 |
| US-007 | Story | Use the app in a desktop or mobile browser | 5 | frontend-agent | US-004, US-005 |

## Unscheduled

_Nothing unscheduled._
<!-- sdlc:auto:end sprints -->
