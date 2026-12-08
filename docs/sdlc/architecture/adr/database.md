<!-- sdlc:auto:start adr -->
# ADR-0003: Use PostgreSQL 16 for Database

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Database technology does the project use? Decided in architecture v1.

## Considered Options

- PostgreSQL 16
- None needed for this MVP

## Decision Outcome

Chosen option: PostgreSQL 16, because Provisioned as approved. The actual store for notes is the user's browser (IndexedDB); PostgreSQL holds no application tables here.

## Consequences

The instance sits effectively unused and would only gain a role if optional cloud backup/sync were later added — both explicitly out of scope.
<!-- sdlc:auto:end adr -->