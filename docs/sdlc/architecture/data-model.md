# Data Model

<!-- sdlc:auto:start entities -->
### note

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | auto-increment key (IndexedDB) | True | — | False |
| text | string (plain text, may be empty) | False | — | False |
| created_at | ISO 8601 timestamp | False | — | False |
| modified_at | ISO 8601 timestamp (indexed for newest-first ordering) | False | — | False |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
_No relationships recorded._
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  note {
    auto_increment_key__IndexedDB_ id PK
    string__plain_text__may_be_empty_ text
    ISO_8601_timestamp created_at
    ISO_8601_timestamp__indexed_for_newest_first_ordering_ modified_at
  }
```
<!-- sdlc:auto:end er-diagram -->
