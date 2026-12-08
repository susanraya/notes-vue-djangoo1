# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

Lets a single user create plain-text notes and edit their text later, with automatic created/last-modified timestamps.

Goal: a single user can capture thoughts as plain-text notes and change the text of an existing note later. Notes are plain text only, with no rich-text formatting, images, attachments, checklists, or drawing (assumption to be confirmed). Created and last-modified timestamps are recorded automatically, never set manually by the user. Stories: US-001 (create a new plain-text note), US-002 (edit the text of an existing note).

**Related:** US-001, US-002

### EPIC-002 · approved · source: planning:EPIC-002

Lets a user remove a note they no longer need so it is gone from the list and from device storage.

Goal: the user can remove a note they no longer need so that it leaves the list and is no longer stored on the device. Story: US-003 (delete a note).

**Related:** US-003

### EPIC-003 · approved · source: planning:EPIC-003

Shows all notes in a single flat, newest-first list with a title and snippet per note; no tags, folders, or pinning.

Goal: all notes are shown in a single flat list ordered newest first. There are no tags, folders/notebooks, or pinning -- the flat list plus search are the only ways to find a note (decision/out of scope). Each list entry shows the note's first line as a title plus a short snippet of the following text. Story: US-004 (view all notes newest first with title and snippet).

**Related:** US-004

### EPIC-004 · approved · source: planning:EPIC-004

A search box filters the flat note list live as the user types, case-insensitively.

Goal: a search box filters the flat list live as the user types. Matching is against the note text and is case-insensitive (assumption to be confirmed). Story: US-005 (filter the note list by searching text).

**Related:** US-005

### EPIC-005 · approved · source: planning:EPIC-005

Notes persist only in this browser on this device via IndexedDB, surviving reloads, with no sync or cloud backup.

Goal: notes are stored only in this browser on this device using the browser's local storage (IndexedDB) so they survive reloads. There is no sync across devices and no cloud backup (out of scope). Clearing the browser's data removes the notes (assumption to be surfaced to the user). Story: US-006 (notes survive a browser reload).

**Related:** US-006

### EPIC-006 · approved · source: planning:EPIC-006

Delivers the app as a responsive, login-free, free-to-use browser web app for desktop and mobile.

Goal: the app is delivered as a responsive browser-based web app that works in a desktop or mobile browser. It is not a native iOS/Android or desktop application (out of scope). The app is free with no payments, billing, or sign-up (assumption to be confirmed), and there are no accounts or login. Story: US-007 (use the app in a desktop or mobile browser).

**Related:** US-007

### SPRINT-1 · approved · source: planning:Sprint 1

First sprint of plan v1: stand up on-device note storage and deliver create, edit, delete, and reload-persistence of notes.

Goal: Stand up the on-device note storage layer and deliver create, edit, delete, and reload-persistence of notes. Capacity: 20 points. Items: EPIC-001 (epic, unassigned), US-001 Create a new plain-text note (8 pts, frontend-agent) with tasks US-001-T1 Implement IndexedDB storage module for notes, US-001-T2 Implement note creation UI with automatic timestamps, US-001-T3 Enforce plain-text-only capture on input/paste; US-002 Edit the text of an existing note (5 pts, frontend-agent); EPIC-002 (epic, unassigned); US-003 Delete a note (3 pts, frontend-agent). Planned points total 16 of 20 capacity.

**Related:** EPIC-001, US-001, US-002, EPIC-002, US-003

### SPRINT-2 · approved · source: planning:Sprint 2

Second sprint of plan v1: deliver the flat reverse-chronological list with title/snippet, live case-insensitive search, and a responsive layout.

Goal: Deliver the flat reverse-chronological list with title/snippet, live case-insensitive search, and a responsive layout across desktop and mobile. Capacity: 20 points. Items: EPIC-003 (epic, unassigned); US-004 View all notes newest first with title and snippet (8 pts, frontend-agent) with tasks US-004-T1 Implement reverse-chronological note retrieval from IndexedDB, US-004-T2 Implement virtualized list rendering, US-004-T3 Implement title/snippet extraction and list item UI; EPIC-004 (epic, unassigned); US-005 Filter the note list by searching text (5 pts, frontend-agent); EPIC-005 (epic, unassigned); US-006 Notes survive a browser reload (3 pts, frontend-agent); EPIC-006 (epic, unassigned); US-007 Use the app in a desktop or mobile browser (5 pts, frontend-agent). Planned points total 21, exceeding the stated 20-point capacity.

**Related:** EPIC-003, US-004, EPIC-004, US-005, EPIC-005, US-006, EPIC-006, US-007
<!-- sdlc:auto:end narrative -->
