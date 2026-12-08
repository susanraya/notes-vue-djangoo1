<!-- sdlc:auto:start adr -->
# ADR-0002: Use Django 5.1 for Backend

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Backend technology does the project use? Decided in architecture v1.

## Considered Options

- Django 5.1
- Flask
- Node/Express

## Decision Outcome

Chosen option: Django 5.1, because Provisioned exactly as approved and deployed on AWS, exposing only a health endpoint. It intentionally hosts no note data because notes live in the browser (NFR-002).

## Consequences

In this MVP the backend performs no business function, so it is operational overhead that exists only to match the approved stack and to leave room for future, out-of-scope capabilities.
<!-- sdlc:auto:end adr -->