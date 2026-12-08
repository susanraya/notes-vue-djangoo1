# Planning

> Maintained by QuorQ AI SDLC. Text between `sdlc:auto` markers is regenerated; anything outside them is yours and is kept.

<!-- sdlc:auto:start narrative -->
### EPIC-001 · approved · source: planning:EPIC-001

A single user can capture thoughts as plain-text notes and later change the text of an existing note. Notes are plain text only, with automatic created/last-modified timestamps that the user never sets manually.

Epic goal: enable creating and editing plain-text notes. No rich-text formatting, images, attachments, checklists, or drawing (assumption to be confirmed). Related stories: US-001 (create a new plain-text note), US-002 (edit the text of an existing note).

**Related:** US-001, US-002

### EPIC-002 · approved · source: planning:EPIC-002

The user can remove a note they no longer need so it leaves the list and is no longer stored on the device.

Epic goal: support deleting notes so the list only contains notes that still matter. Related story: US-003 (delete a note).

**Related:** US-003

### EPIC-003 · approved · source: planning:EPIC-003

All notes are shown in a single flat list ordered newest first, each entry showing a first-line title and a snippet, with no tags, folders, or pinning.

Epic goal: browse notes as a flat reverse-chronological list. Flat list plus search are the only ways to find a note (decision/out of scope: tags, folders/notebooks, pinning). Related story: US-004 (view all notes newest first with title and snippet).

**Related:** US-004

### EPIC-004 · approved · source: planning:EPIC-004

A search box filters the flat list live as the user types, matching against note text case-insensitively.

Epic goal: let the user search and filter notes. Matching is against note text and is case-insensitive (assumption to be confirmed). Related story: US-005 (filter the note list by searching text).

**Related:** US-005

### EPIC-005 · approved · source: planning:EPIC-005

Notes are stored only in this browser on this device using IndexedDB so they survive reloads, with no cross-device sync or cloud backup.

Epic goal: on-device persistence in the browser. Clearing the browser's data removes the notes (assumption to be surfaced to the user). No sync across devices and no cloud backup (out of scope). Related story: US-006 (notes survive a browser reload).

**Related:** US-006

### EPIC-006 · approved · source: planning:EPIC-006

The app is delivered as a responsive browser-based web app for desktop and mobile browsers, free with no payments, billing, sign-up, or accounts.

Epic goal: responsive web app across desktop and mobile. Not a native iOS/Android or desktop application (out of scope). Free with no payments, billing, or sign-up (assumption to be confirmed); no accounts or login. Related story: US-007 (use the app in a desktop or mobile browser).

**Related:** US-007
<!-- sdlc:auto:end narrative -->
