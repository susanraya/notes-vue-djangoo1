<!-- sdlc:auto:start adr -->
# ADR-0001: Use Vue 3 for Frontend

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Frontend technology does the project use? Decided in architecture v1.

## Considered Options

- Vue 3
- React
- Svelte

## Decision Outcome

Chosen option: Vue 3, because The entire product is delivered as a Vue 3 SPA that owns all logic: note editing, flat newest-first list with derived title/snippet, live case-insensitive search, responsive layout, and IndexedDB persistence. It reads the backend base URL from VITE_API_BASE_URL via Vite.

## Consequences

All application behaviour lives client-side, so correctness and data durability depend on the browser; clearing browser data loses notes (accepted per NFR-004).
<!-- sdlc:auto:end adr -->