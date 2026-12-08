# Product Requirements

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Summary

### REQ-001 · approved · source: requirements:technology-stack

Product owner approved a fixed technology stack: Django 5.1 backend, Vue 3 frontend, PostgreSQL 16 database, hosted on AWS. The design must use exactly these, no substitutions.

Backend: Django 5.1. Frontend: Vue 3. Database: PostgreSQL 16. Cloud: AWS. Note: PostgreSQL is specified as the approved database option but, per the requirements input itself, it is not actually used to store notes -- notes live only in the user's browser (IndexedDB), so PostgreSQL would sit unused unless cloud backup/sync is added later (explicitly out of scope).

### REQ-002 · approved · source: requirements:technology-stack

AWS is the only approved hosting option, used solely to deliver a small static web app to one user; no sensitive data is hosted since notes never leave the user's device.

AWS is described as more than enough to serve a small static web app reliably to a single person from anywhere. Hosting carries no sensitive data because notes are never sent to or stored on a server. No other third-party services or integrations are specified.

### REQ-003 · approved · source: requirements:scope

Scope is a lightweight, single-user, no-login notes app: plain-text create/edit/delete, flat reverse-chronological list with search, on-device-only storage. Sync/backup, organization features, and native apps are explicitly excluded.

Delivery scope: lightweight. Requirements version: 1. In scope: create a plain-text note; edit a note's text; delete a note; flat reverse-chronological note list with first-line title and snippet; live case-insensitive search filtering the list; notes survive browser reloads on the same device; automatic created/modified timestamps per note; responsive layout for desktop and mobile; notes stored only in this browser (IndexedDB), lost if browser data is cleared; plain text only (no formatting/images/attachments/checklists); no tags/folders/pinning; free app with no payments, billing, or sign-up. Out of scope -- not to be designed or built: cross-device sync and cloud backup; tags, folders/notebooks, and pinning; native mobile/desktop app.

### REQ-004 · approved · source: requirements:feature-group:Using the app

Covers immediate, login-free app access and a responsive layout for both desktop and mobile browsers.

- Open with no login: usable immediately, no account/login/sign-up; free with no payments or billing.
- Responsive desktop and mobile layout: layout adapts to screen size so list, search, and note editing stay legible on wide desktop screens and all actions stay usable on small mobile screens.

### REQ-005 · approved · source: requirements:feature-group:Writing notes

Covers creating and editing plain-text notes, automatic timestamping, and safe handling of emptied notes.

- Create a plain-text note: user creates a note and types plain text; note stores exactly the text typed and appears in the note list.
- Plain text only: notes store and show plain text only; markdown symbols, pasted images, or attachments are kept as plain text with no formatting, images, attachments, checklists, or drawing.
- Automatic timestamps: each note records creation and last-modified time automatically; editing updates last-modified time while created time stays unchanged.
- Edit a note's text: user can open an existing note, change its text, save it, and see the updated text next time it is viewed.
- Keep empty notes safe: if all text is removed, the note is kept as an empty note and clearly handled, without corrupting the list.

### REQ-006 · approved · source: requirements:feature-group:Browsing and search

Covers the flat reverse-chronological note list with title/snippet display, live case-insensitive search, and clear/no-match handling.

- Flat list newest first: all notes appear in a single flat list ordered most recent first; no tags, folders, or pinning -- flat list and search are the only ways to find a note.
- Title and snippet per note: each list entry shows the note's first line as a title with a short snippet of following text beneath it.
- Live search filter: a search box filters the list live as the user types, showing only notes whose text contains the search term; matching is case-insensitive.
- Clear search and no-match message: clearing the search box shows the full reverse-chronological list again; when no note matches, the list shows no notes and makes clear nothing matched.
- Also includes: deleting a note removes it from the list and browser storage, and it does not reappear after reloading.

### REQ-007 · approved · source: requirements:feature-group:Saving on device

Covers on-device persistence of notes across reloads and the limitation that notes exist only on the one device/browser.

- Notes survive a browser reload: notes, with text and timestamps intact, are saved in the browser so they remain present after reloading the page or reopening the app in the same browser on the same device.
- Stored only on this device: notes are stored only in this browser on this device, with no cross-device sync and no cloud backup; the user is made aware that clearing browser data removes the stored notes.

### REQ-008 · approved · source: requirements:NFR-001

Performance: list and search must stay responsive for a single user with up to a few thousand notes on one device.

For a single user with up to a few thousand notes on one device, opening and scrolling the flat list and filtering it with search must stay usable and responsive. Target: up to a few thousand notes on one device.

### REQ-009 · approved · source: requirements:NFR-002

Privacy: notes are held only in the user's own browser/device and are never sent to or stored on a server.

Notes are held only in the user's own browser on their device and are never sent to or stored on a server; there is no server-side account data, so no one else can read the notes.

### REQ-010 · approved · source: requirements:NFR-003

Compatibility: the app must run as a responsive browser-based web app on both desktop and mobile browsers, with no native app required.

The app runs as a responsive browser-based web app that works in both desktop and mobile browsers, with no native mobile or desktop app required.

### REQ-011 · approved · source: requirements:NFR-004

Availability (accepted risk): there is no sync or backup, so notes are permanently lost if the browser's data for the app is cleared.

Accepted risk: notes live only in this browser on this device; there is no cross-device sync and no cloud backup, and clearing the browser's data for the app permanently removes the notes.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start summary -->
**Requirements version:** v1  
**Delivery scope:** lightweight  
**Approved:** 2026-12-08

**Capabilities in scope:** Create a plain-text note, Edit a note's text, Delete a note, Flat reverse-chronological note list with first-line title and snippet, Live case-insensitive search that filters the list, Notes that survive browser reloads on the same device, Automatic created and modified timestamps per note, Responsive layout for desktop and mobile browsers, Notes stored only in this browser (IndexedDB), lost if browser data is cleared, Plain text only — no formatting, images, attachments or checklists, No tags, folders or pinning — flat list plus search only, Free app with no payments, billing or sign-up

**Approved technology stack:**

| Layer | Choice | Rationale |
|---|---|---|
| backend | Django | — |
| cloud | AWS | AWS is the only hosting option and it is more than enough to serve a small static web app to one person reliably from anywhere. Since your notes never leave the user's device, hosting carries no sensitive data — AWS is simply where the app is delivered from. |
| database | PostgreSQL | PostgreSQL is the only database option, and I'm flagging that it does not actually store your notes: by your own decision, notes live only in the browser (IndexedDB) and there is no server-side account data. The real 'database' for this product is the user's own browser. PostgreSQL would sit unused unless you later decide to add optional cloud backup or sync — both of which you explicitly put out of scope. |
| frontend | Vue | — |
<!-- sdlc:auto:end summary -->

<!-- sdlc:auto:start epics -->
## EPIC-001: Create and edit plain-text notes

A single user can capture their thoughts as plain-text notes and change the text of an existing note later. Notes are plain text only — there is no rich-text formatting, images, attachments, checklists, or drawing (assumption to be confirmed). Each note automatically records when it was created and when it was last modified; the user never sets these timestamps manually.

### US-001: Create a new plain-text note

**Priority:** critical

> As a user of the notes app, I want to create a new note and type plain text into it, so that I can quickly capture a thought or piece of information.

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | the app is open | I choose to create a new note and type plain text into it | a new note is created containing exactly the text I typed and it appears in my note list |
| AC-002 | I am creating a note | I type formatting such as markdown symbols, or paste an image or attachment | the note stores and shows only plain text (assumption: plain text only — no rich-text formatting, images, attachments, checklists, or drawing) |
| AC-003 | I create a new note | the note is saved | a created timestamp and a last-modified timestamp are recorded automatically without my input |

### US-002: Edit the text of an existing note

**Priority:** critical

> As a user of the notes app, I want to open an existing note and change its text, so that I can keep my notes up to date and correct mistakes.

| ID | Given | When | Then |
|---|---|---|---|
| AC-004 | a note already exists | I open it, change the text and the change is saved | the note shows the updated text the next time I view it |
| AC-005 | I edit and save a change to a note | the note is saved | its last-modified timestamp is updated to the time of the edit while its created timestamp stays unchanged |
| AC-006 | I edit a note | I remove all of its text | the note is retained as an empty note (or clearly handled) and does not corrupt the list |

## EPIC-002: Delete notes

The user can remove a note they no longer need so that it leaves the list and is no longer stored on the device.

### US-003: Delete a note

**Priority:** high

> As a user of the notes app, I want to delete a note I no longer want, so that my list only contains notes that still matter to me.

| ID | Given | When | Then |
|---|---|---|---|
| AC-007 | a note exists in my list | I choose to delete it | the note is removed from the list and is no longer stored in the browser |
| AC-008 | I have deleted a note | I reload the app | the deleted note does not reappear |

## EPIC-003: Browse notes as a flat reverse-chronological list

All notes are shown in a single flat list ordered newest first. There are no tags, folders/notebooks, or pinning — the flat list plus search are the only ways to find a note (decision/out of scope). Each list entry shows the note's first line as a title plus a short snippet of the following text.

### US-004: View all notes newest first with title and snippet

**Priority:** high

> As a user of the notes app, I want to see all my notes in one flat list ordered newest first, each showing a title and a snippet, so that I can scan and recognise my notes at a glance.

| ID | Given | When | Then |
|---|---|---|---|
| AC-009 | I have several notes | I open the app | all notes appear in one flat list ordered by most recent first |
| AC-010 | a note has multiple lines of text | it is shown in the list | its first line is shown as the title and a snippet of the following text is shown beneath it |
| AC-011 | I want to narrow my notes | I look for a way to organise them | only the flat list and the search box are available — there are no tags, folders, or pinning (out of scope for this version) |
| AC-012 | I have up to a few thousand notes on this device | I open and scroll the list | the list remains usable and responsive for a single user |

## EPIC-004: Search and filter notes

A search box filters the flat list live as the user types. Matching is against the note text and is case-insensitive (assumption to be confirmed).

### US-005: Filter the note list by searching text

**Priority:** high

> As a user of the notes app, I want to type into a search box and have the list filter to matching notes as I type, so that I can find a specific note quickly without scrolling.

| ID | Given | When | Then |
|---|---|---|---|
| AC-013 | I have several notes | I type text into the search box | the list updates live to show only notes whose text contains what I typed |
| AC-014 | I search using a different letter case than the note text | the text otherwise matches | the matching note is still shown (case-insensitive matching) |
| AC-015 | I have typed a search term | I clear the search box | the full flat reverse-chronological list is shown again |
| AC-016 | no note matches my search term | the filter is applied | the list shows no notes and makes clear that nothing matched |

## EPIC-005: On-device persistence in the browser

Notes are stored only in this browser on this device using the browser's local storage (IndexedDB) so they survive reloads. There is no sync across devices and no cloud backup (out of scope). Clearing the browser's data removes the notes (assumption to be surfaced to the user).

### US-006: Notes survive a browser reload

**Priority:** critical

> As a user of the notes app, I want my notes to still be there after I reload or reopen the browser, so that I do not lose what I have written.

| ID | Given | When | Then |
|---|---|---|---|
| AC-017 | I have created notes | I reload the page or reopen the app in the same browser on the same device | all my notes are still present with their text and timestamps intact |
| AC-018 | I am using the app | notes are saved | they are stored only in this browser on this device (IndexedDB) with no cross-device sync and no cloud backup |
| AC-019 | notes are stored only in the browser | the user clears their browser data for this app | the stored notes are removed, and this limitation is made clear to the user (assumption: clearing browser data deletes notes) |

## EPIC-006: Responsive web app across desktop and mobile

The app is delivered as a responsive browser-based web app that works in a desktop or mobile browser. It is not a native iOS/Android or desktop application (out of scope). The app is free with no payments, billing, or sign-up (assumption to be confirmed), and there are no accounts or login.

### US-007: Use the app in a desktop or mobile browser

**Priority:** high

> As a user of the notes app, I want the app to adapt to the size of my screen in whatever browser I use, so that I can read and manage my notes comfortably on desktop or mobile.

| ID | Given | When | Then |
|---|---|---|---|
| AC-020 | I open the app in a desktop browser | the page loads | the list, search, and note editing are laid out legibly for a wide screen |
| AC-021 | I open the app in a mobile browser | the page loads | the layout adapts to the small screen and all actions (create, edit, delete, search) remain usable |
| AC-022 | I want to use the app | I start it | I can use it immediately with no login or account, and it is free with no payments, billing, or sign-up (assumption) |
<!-- sdlc:auto:end epics -->
