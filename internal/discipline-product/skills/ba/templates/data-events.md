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

_Logical, storage-agnostic domain model. Physical SQL DDL, PK storage types, indexes, and migrations belong in backend persistence (`sql-schema`), not in this document._

### Data Topology Profile & Context Ownership

- **Profile:** `monolith-sql` _(select one: `monolith-sql` | `hybrid-sql-cache` | `polyglot-nosql` | `distributed-microservices`)_
- **Cross-service rule:** Under `distributed-microservices`, never share write tables or cross-service foreign keys; link foreign contexts via opaque IDs, contracts, or domain events.

| Bounded Context | Owned Entities | Consistency (`strong` / `eventual`) | Idempotency / Outbox Expectation | Linked REQ / EVT |
| :--- | :--- | :--- | :--- | :--- |
| Core Content | `Article`, `ArticleTranslation`, `Locale` | `strong` within context | Transactional outbox for publish events (`idempotencyKey`) | `REQ-01`, `EVT-01` |
| Access Control | `User`, `Permission`, `UserPermission` | `strong` on grant/revoke | Replay-safe grant/revoke keyed by `(userId, permissionId)` | `REQ-02` |

| Entity | Field | Logical Type | Required | Constraints / Privacy | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| User | `id` | `identifier` | Yes | Unique immutable identifier | `[ASSUMPTION owner=@author]` |
| User | `isSuperAdmin` | `boolean` | Yes | Elevated bypass flag (sensitive) | `[ASSUMPTION owner=@author]` |
| Permission | `code` | `string` | Yes | Unique capability key | `[ASSUMPTION owner=@author]` |
| UserPermission | `grantedAt` | `timestamp(UTC)` | Yes | Audit timestamp on direct grant | `[ASSUMPTION owner=@author]` |
| Locale | `code` | `string` | Yes | Unique locale tag; one default active | `[ASSUMPTION owner=@author]` |
| Article | `id` | `identifier` | Yes | Unique immutable identifier | `[ASSUMPTION owner=@author]` |
| Article | `status` | `enum(draft, active, archived)` | Yes | Container visibility authority | `[ASSUMPTION owner=@author]` |
| ArticleTranslation | `localeCode` | `string` | Yes | References `Locale.code` | `[ASSUMPTION owner=@author]` |
| ArticleTranslation | `slug` | `string` | Yes | Unique per locale (active records) | `[ASSUMPTION owner=@author]` |
| ArticleTranslation | `status` | `enum(draft, scheduled, published, archived)` | Yes | Per-locale publish authority | `[ASSUMPTION owner=@author]` |
| Record | `id` | `identifier` | Yes | Unique immutable identifier | `[ASSUMPTION owner=@author]` |
| Record | `createdAt` | `timestamp(UTC)` | Yes | Creation timestamp (immutable) | `[ASSUMPTION owner=@author]` |

### Logical ERD & Relationships

```mermaid
erDiagram
    User ||--o{ UserPermission : grants
    Permission ||--o{ UserPermission : assigned
    User ||--|| UserProfile : owns
    Locale ||--o{ ArticleTranslation : localizes
    Article ||--o{ ArticleTranslation : translates
```

| From | Cardinality | To | Ownership & Lifecycle Rule | Linked REQ |
| :--- | :--- | :--- | :--- | :--- |
| `User` | `1:1` | `UserProfile` | Owned child; archive or remove with parent `User` | `REQ-02` |
| `User` | `1:N` | `UserPermission` | Direct RBAC grant (`N:N` via `UserPermission` to `Permission`) | `REQ-02` |
| `Permission` | `1:N` | `UserPermission` | Revoke/cascade grants when permission is retired | `REQ-02` |
| `Article` | `1:N` | `ArticleTranslation` | Owned localized child keyed by `(articleId, localeCode)` | `REQ-01` |
| `Locale` | `1:N` | `ArticleTranslation` | Restrict removal while referenced by translations | `REQ-01` |

### State Transitions & Domain Invariants

| Entity | From State | Trigger / Action | To State | Invariant / Guard | Linked REQ / EVT |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Article` | `draft` | Activate container | `active` | At least one valid translation exists | `REQ-01` |
| `ArticleTranslation` | `draft` | Schedule / Publish | `published` | Parent `Article` is `active`; `slug` unique in locale | `REQ-01`, `EVT-01` |
| `ArticleTranslation` | `published` | Archive locale | `archived` | Terminal unless explicitly republished | `REQ-01` |

- **Mutability vs. append-only:** `User`, `Article`, and `ArticleTranslation` are mutable; audit/event records are immutable and append-only after creation.
- **Retention & privacy:** Document erasure/anonymization behavior for PII fields and whether deleted business keys may be reused.

## Domain & Analytics Events

- **EVT-01**: `record.created`
  - Trigger: Successful persistence of a new `Record` (references `REQ-01`).
  - Payload: `{ recordId: string, actorRole: string, occurredAt: string, idempotencyKey: string }`.
  - Privacy: Do not include raw secrets, tokens, or unredacted personal fields.

## Facts, Assumptions & Open Questions

- `[FACT source=user-input]` Confirm which fields are persisted vs. derived.
- `[ASSUMPTION owner=@author]` Event delivery semantics (at-least-once via transactional outbox with `idempotencyKey`).
- `TBD(@author)` Confirm retention window, soft-delete recovery needs, and audit export requirements.
