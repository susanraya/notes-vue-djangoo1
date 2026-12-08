<!-- sdlc:auto:start adr -->
# ADR-0004: Use AWS for Cloud

Status: Accepted  
Date: 2026-12-08

## Context and Problem Statement

Which Cloud technology does the project use? Decided in architecture v1.

## Considered Options

- AWS
- None needed for this MVP

## Decision Outcome

Chosen option: AWS, because Hosts the static Vue 3 SPA (S3/CloudFront) delivered reliably to a single user anywhere, plus the approved Django and PostgreSQL tiers. Carries no sensitive data since notes stay on-device.

## Consequences

More infrastructure than a purely static app needs, but required to honour the approved backend and database.
<!-- sdlc:auto:end adr -->