---
schemaVersion: 1
docType: data-events
id: DATA-001
title: Data Dictionary & Event Contract
status: draft
contracts:
  - packages/contracts/src/events.ts
---

# Data Dictionary & Event Contract

## Entities & Data Dictionary

| Entity | Field | Type | Required | Constraints / Privacy | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Record | `id` | `string` | Yes | Unique immutable identifier | `[ASSUMPTION owner=@author]` |
| Record | `createdAt` | `string` | Yes | ISO-8601 UTC timestamp | `[ASSUMPTION owner=@author]` |

## Domain & Analytics Events

- **EVT-01**: `record.created`
  - Trigger: Successful persistence of a new `Record` (references `REQ-01`).
  - Payload: `{ recordId: string, actorRole: string, occurredAt: string }`.
  - Privacy: Do not include raw secrets, tokens, or unredacted personal fields.

## Facts, Assumptions & Open Questions

- `[FACT source=user-input]` Confirm which fields are persisted vs. derived.
- `[ASSUMPTION owner=@author]` Event delivery semantics (at-least-once with idempotency key).
- `TBD(@author)` Confirm retention window and audit export requirements.
