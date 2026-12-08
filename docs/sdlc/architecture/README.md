# Architecture

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
## Overview

### ARCH-OVERVIEW · approved · source: architecture:summary

Approved architecture (v1) for a privacy-first, single-device notes app: all note logic and storage lives in the Vue 3 SPA's IndexedDB; the Django/PostgreSQL tier is provisioned per the approved stack but handles no note data.

Decision: deliver the entire product as a Vue 3 SPA. Notes are created, edited, searched and persisted entirely client-side in IndexedDB on the user's own device - no account, no login, no note data ever leaves the browser. The approved stack is honoured exactly even though the backend (Django 5.1) and database (PostgreSQL 16) store no note data, by the product owner's explicit decision; cross-device sync and cloud backup are explicitly out of scope. The SPA and backend tier are served from separate origins per standard deployment practice. Status: approved, version 1.

### ARCH-COMPONENT-SPA · approved · source: architecture:component:spa

The Notes Web App is a Vue 3 single-page application and is the entire product: it creates, edits and deletes plain-text notes, derives a title/snippet, renders a reverse-chronological list, provides live case-insensitive search, adapts to desktop/mobile, and persists everything in IndexedDB.

Component: Notes Web App (Vue 3 SPA), technology Vue 3. Responsibilities: create/edit/delete plain-text notes; derive first-line title and snippet; render a flat reverse-chronological note list; live case-insensitive search filtering; responsive desktop/mobile layout; persist all notes with timestamps in IndexedDB so they survive reloads. No note data is ever sent to a server (NFR-002).

**Related:** NFR-002

### ARCH-COMPONENT-API · approved · source: architecture:component:api

The Backend Service is a Django 5.1 deployment that exists to satisfy the approved stack but hosts no note data and exposes no note endpoints - notes live only in the browser.

Component: Backend Service, technology Django 5.1. Deployed per the approved stack. Hosts no note data and exposes no note endpoints because notes live only in the browser (NFR-002). Currently serves only a health/config endpoint for operations, and provides a placeholder for future, currently out-of-scope capabilities.

**Related:** NFR-002

### ARCH-COMPONENT-DB · approved · source: architecture:component:db

The PostgreSQL database is provisioned per the approved stack but stores no note content; it sits effectively unused unless optional cloud backup/sync is added in future (explicitly out of scope today).

Component: PostgreSQL Database, technology PostgreSQL 16. Provisioned per the approved stack. Stores no note content - notes persist only in the user's browser via IndexedDB. Sits effectively unused unless optional cloud backup/sync is later added, which the product owner has put out of scope.

**Related:** NFR-002

### ARCH-PATH-CREATE · approved · source: architecture:critical-path:create-note

Critical path for creating and saving a plain-text note entirely client-side.

User types plain text; the SPA strips any formatting to plain text; derives the title from the first line and a snippet from the following text; stamps created and modified times automatically; writes the note to IndexedDB.

### ARCH-PATH-EDIT · approved · source: architecture:critical-path:edit-note

Critical path for editing an existing note, including clearing its text, without corrupting list order.

User opens a note and edits the text (including emptying it). On save, the modified timestamp updates while the created timestamp stays unchanged. The list is re-sorted newest-first without corruption.

### ARCH-PATH-SEARCH · approved · source: architecture:critical-path:live-search

Critical path for live, case-insensitive search filtering of the note list as the user types.

As the user types, the SPA filters the loaded notes case-insensitively against note text, preserving newest-first order. Clearing the search box restores the full list. An empty result set shows a clear no-match message.

### ARCH-PATH-PERSIST · approved · source: architecture:critical-path:persistence

Critical path ensuring notes survive page reloads and that deletions do not reappear.

On startup, the SPA opens the IndexedDB store, reads all notes, and renders them newest first, so notes with text and timestamps survive reloads. Deletions are removed from the store and do not reappear after reload.

### ARCH-ENTITY-NOTE · approved · source: architecture:entity:note

The sole data entity in the system is a note, stored only in the browser's IndexedDB.

Entity: note. Fields: id, text, created_at, modified_at. No server-side or database schema exists for this entity - it lives exclusively in the client's IndexedDB.

### ARCH-ENDPOINT-HEALTH · approved · source: architecture:endpoint:GET /api/health

The only backend endpoint is a health check; it carries no note data.

GET /api/health - operational health check for the deployed Django backend. Returns service status only; no note data is involved, consistent with the decision that notes never leave the browser (NFR-002).

**Related:** NFR-002

### ARCH-DEPLOY-SPA · approved · source: architecture:deployment-node:spa-static-hosting

The Vue 3 SPA is built as a static Vite bundle and served via Amazon S3 + CloudFront.

Deployment node: SPA Static Hosting. Infrastructure: Amazon S3 + CloudFront. Software: static Vue 3 build produced by Vite.

### ARCH-DEPLOY-API · approved · source: architecture:deployment-node:backend-service

The Django backend runs on AWS compute behind Gunicorn.

Deployment node: Backend Service. Infrastructure: AWS (Elastic Beanstalk or ECS on Fargate). Software: Django 5.1 on Gunicorn, Python 3.12.

### ARCH-DEPLOY-DB · approved · source: architecture:deployment-node:postgresql-database

PostgreSQL is provisioned via Amazon RDS, though it currently holds no application data.

Deployment node: PostgreSQL Database. Infrastructure: Amazon RDS for PostgreSQL. Software: PostgreSQL 16.

### ARCH-TECH-FRONTEND · approved · source: architecture:technology-decision:frontend

Frontend technology decision: Vue 3, chosen over React and Svelte, to own the entire product's logic client-side.

Selected: Vue 3. Alternatives considered: React, Svelte. Rationale given: the entire product is delivered as a Vue 3 SPA that owns all logic - note editing, flat newest-first list with derived title/snippet, live case-insensitive search, responsive layout, and IndexedDB persistence. It reads the backend base URL from VITE_API_BASE_URL via Vite.

### ARCH-TECH-BACKEND · approved · source: architecture:technology-decision:backend

Backend technology decision: Django 5.1, chosen over Flask and Node/Express, deployed per the approved stack but exposing only a health endpoint.

Selected: Django 5.1. Alternatives considered: Flask, Node/Express. Rationale given: provisioned exactly as approved and deployed on AWS, exposing only a health endpoint. It intentionally hosts no note data because notes live in the browser (NFR-002).

**Related:** NFR-002

### ARCH-TECH-DB · approved · source: architecture:technology-decision:database

Database technology decision: PostgreSQL 16, with no alternatives needed for this MVP since it holds no application tables.

Selected: PostgreSQL 16. Alternatives considered: none needed for this MVP. Rationale given: provisioned as approved; the actual store for notes is the user's browser (IndexedDB); PostgreSQL holds no application tables here.

### ARCH-TECH-CLOUD · approved · source: architecture:technology-decision:cloud

Cloud platform decision: AWS, with no alternatives needed for this MVP, hosting both the static SPA and the provisioned-but-unused backend tier.

Selected: AWS. Alternatives considered: none needed for this MVP. Rationale given: hosts the static Vue 3 SPA (S3/CloudFront) delivered reliably to a single user anywhere, plus the approved Django and PostgreSQL tiers. Carries no sensitive data since notes stay on-device.
<!-- sdlc:auto:end narrative -->

<!-- sdlc:auto:start building-blocks -->
## Building Block View

| ID | Name | Technology | Responsibility | Depends on |
|---|---|---|---|---|
| spa | Notes Web App (Vue 3 SPA) | Vue 3 | The entire product: create/edit/delete plain-text notes, derive first-line title and snippet, render the flat reverse-chronological list, live case-insensitive search filtering, responsive desktop/mobile layout, and persist all notes with timestamps in IndexedDB so they survive reloads. No note data is ever sent to a server (NFR-002). | — |
| api | Backend Service | Django 5.1 | Deployed per the approved stack. Hosts no note data and exposes no note endpoints because notes live only in the browser (NFR-002). Serves a health/config endpoint for operations and provides a place for future, currently out-of-scope capabilities. | db |
| db | PostgreSQL Database | PostgreSQL 16 | Provisioned per the approved stack. Stores no note content — notes persist only in the user's browser (IndexedDB). It sits effectively unused unless optional cloud backup/sync is later added, which the product owner put out of scope. | — |

```mermaid
graph TD
  c_spa["Notes Web App (Vue 3 SPA)"]
  c_api["Backend Service"]
  c_db["PostgreSQL Database"]
  c_api --> c_db
```
<!-- sdlc:auto:end building-blocks -->

<!-- sdlc:auto:start runtime -->
## Runtime View

### Create and save a plain-text note

User types plain text, the SPA strips any formatting to plain text, derives the title from the first line and a snippet from the following text, stamps created and modified times automatically, and writes the note to IndexedDB.

- **Components:** spa
- **Modules:** NoteEditor.vue, notesStore, db/indexeddb.js
- **Key functions:** createNote(text), deriveTitleAndSnippet(text), putNote(note), nowTimestamp()

```mermaid
sequenceDiagram
  participant U as User
  participant V as Vue SPA
  participant I as IndexedDB
  U->>V: Type plain text and save
  V->>V: Strip to plain text and derive title plus snippet
  V->>I: put note with created and modified timestamps
  I-->>V: Stored key
  V-->>U: Note appears at top of the list
```

### Edit an existing note

User opens a note, edits the text (including emptying it), and on save the modified timestamp updates while created stays unchanged; the list is re-sorted newest first without corruption.

- **Components:** spa
- **Modules:** NoteEditor.vue, notesStore, db/indexeddb.js
- **Key functions:** openNote(id), updateNote(id, text), putNote(note)

```mermaid
sequenceDiagram
  participant U as User
  participant V as Vue SPA
  participant I as IndexedDB
  U->>V: Open note and change text
  V->>I: get note by id
  I-->>V: Existing note with created timestamp
  V->>V: Keep created, set modified to now
  V->>I: put updated note
  I-->>V: Confirmed
  V-->>U: Updated text shown and list re-sorted
```

### Live search filter

As the user types, the SPA filters the loaded notes case-insensitively against note text, preserving newest-first order; clearing the box restores the full list, and an empty result shows a clear no-match message.

- **Components:** spa
- **Modules:** SearchBar.vue, NoteList.vue, notesStore
- **Key functions:** filterNotes(term), toLowerCaseMatch(text, term), clearSearch()

```mermaid
sequenceDiagram
  participant U as User
  participant V as Vue SPA
  U->>V: Type search term
  V->>V: Lowercase term and note text, keep matches, preserve newest first
  alt Matches found
    V-->>U: Render filtered list
  else No matches
    V-->>U: Show nothing matched message
  end
```

### Persistence across reloads

On startup the SPA opens the IndexedDB store, reads all notes, and renders them newest first so notes with text and timestamps survive reloads; deletions are removed from the store and do not reappear.

- **Components:** spa
- **Modules:** db/indexeddb.js, notesStore, App.vue
- **Key functions:** openDb(), getAllNotes(), deleteNote(id), sortByModifiedDesc(notes)

```mermaid
sequenceDiagram
  participant U as User
  participant V as Vue SPA
  participant I as IndexedDB
  U->>V: Reload or reopen app
  V->>I: open database and getAll notes
  I-->>V: All stored notes with timestamps
  V->>V: Sort newest first
  V-->>U: Full list restored
```
<!-- sdlc:auto:end runtime -->

<!-- sdlc:auto:start deployment-view -->
## Deployment View

| Name | Service | Runtime | Scaling | Environment |
|---|---|---|---|---|
| SPA Static Hosting | Amazon S3 + CloudFront | Static Vue 3 build (Vite) | CDN edge caching; serves one user reliably from anywhere | dev |
| Backend Service | AWS (Elastic Beanstalk / ECS on Fargate) | Django 5.1 on Gunicorn (Python 3.12) | Single small instance; no note traffic | dev |
| PostgreSQL Database | Amazon RDS for PostgreSQL | PostgreSQL 16 | Single small instance; effectively idle (no note data) | dev |

| Source | Target | Protocol |
|---|---|---|
| SPA Static Hosting | Backend Service | HTTPS |
| Backend Service | PostgreSQL Database | TCP/5432 (TLS) |

```mermaid
graph LR
  n_SPA_Static_Hosting["SPA Static Hosting<br/>Amazon S3 + CloudFront"]
  n_Backend_Service["Backend Service<br/>AWS (Elastic Beanstalk / ECS on Fargate)"]
  n_PostgreSQL_Database["PostgreSQL Database<br/>Amazon RDS for PostgreSQL"]
  n_SPA_Static_Hosting -->|"HTTPS"| n_Backend_Service
  n_Backend_Service -->|"TCP/5432 (TLS)"| n_PostgreSQL_Database
```
<!-- sdlc:auto:end deployment-view -->

<!-- sdlc:auto:start decisions -->
## Architecture Decisions

| Layer | Choice | ADR |
|---|---|---|
| Frontend | Vue 3 | [ADR-0001](adr/frontend.md) |
| Backend | Django 5.1 | [ADR-0002](adr/backend.md) |
| Database | PostgreSQL 16 | [ADR-0003](adr/database.md) |
| Cloud | AWS | [ADR-0004](adr/cloud.md) |
<!-- sdlc:auto:end decisions -->

<!-- sdlc:auto:start links -->
## Related Documents

- [Data Model](data-model.md)
- [API Specification](api/openapi.yaml)
- [Architecture Decision Records](adr/README.md)
<!-- sdlc:auto:end links -->
