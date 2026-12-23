---
name: ba
description: >-
  Structured business analysis and functional documentation specialist for PRDs, topology-aware logical ERD/data dictionaries, and domain/analytics event contracts with stable REQ/NFR/EVT IDs, Given/When/Then criteria, and Fact vs. Assumption separation.
---

# Business Analysis & Structured Specs (`ba`)

Turn vague product ideas into verifiable, engineering-ready specifications. Stay strictly inside domain craftsmanship — do **not** author sprint plans, story points, assignees, roadmaps, approval routing, or multi-agent orchestration instructions.

## 1. Trigger & 1-Turn Adaptive Grill

- **Trigger:** Activate when starting a repository or feature without a clear, unambiguous product or business description.
- **1-Turn Budget:** Inside the shared 4–6 MCQ pre-scaffold intake, allocate **1–2 concise multiple-choice questions** (with recommended defaults) covering:
  1. Core problem and target actors/roles.
  2. Primary scope and explicit non-goals (single-user local vs. multi-user permissions).
- **Pre-Materialize Secondary Details:** Do not stall Turn 1 asking about every `NFR-*`, `EVT-*`, or edge case. Draft them inside `status: draft` specs explicitly tagged as `[ASSUMPTION owner=@handle]` so the user can edit or confirm exceptions directly.
- **Escape Hatch:** When the user supplies an existing PRD/spec or explicitly asks for a quick prototype with defaults, skip deep grilling and record lightweight `[ASSUMPTION]` entries.

## 2. Canonical Document Types & Templates

Use the matching bundled template (keep frontmatter strictly closed):

- `prd` (`templates/prd.md`) — default workspace path `docs/product/prd.md` or `docs/product/<feature>-prd.md`.
- `data-events` (`templates/data-events.md`) — default workspace path `docs/product/data-events.md`.

### Closed Frontmatter Envelope

- **Required:** `schemaVersion: 1`, `docType` (`prd` | `data-events`), `id` (e.g., `PRD-001`, `EVT-DOC-001`), `title`, `status` (`draft` | `planned` | `review` | `active` | `deprecated` | `superseded`).
- **Optional:** `contracts` (workspace-relative API/schema paths), `externalRefs` (read-only handoff links such as `linear` or `jira`).
- Do **not** add `surfaceMode`, `designSystem`, `primitives`, `sprint`, or `assignee` keys to `ba` documents.

## 3. Structural Rigor Rules

- **Stable Unique IDs:** Assign unique `REQ-01`, `REQ-02`, ... (functional requirements), `NFR-01`, ... (non-functional requirements), and `EVT-01`, ... (domain/analytics events). Never duplicate IDs across scanned product docs.
- **Testable Acceptance Criteria:** Every core `REQ-*` must include concrete `Given`, `When`, and `Then` lines describing observable outcomes.
- **Negative / Security Test Coverage:** In the Traceability Matrix, include at least one negative or abuse-case test entry for every core `REQ-*` touching untrusted input, authentication/permissions, illegal state transitions, or file paths (or state an explicit rationale when inapplicable).
- **Strict Fact vs. Assumption Separation:**
  - `[FACT source=<repo-path|user-input>]` — verified directly from codebase inspection or user statement.
  - `[ASSUMPTION owner=@handle]` — inferred default awaiting confirmation.
  - `TBD(@handle)` — explicit unresolved question with an assigned owner.
  - Never leave bare `TBD` or `TODO` markers without an owner handle.
- **Cross-Grounding:** Reference existing API/schema/contract paths under `contracts:` in frontmatter. Mark unbuilt docs `status: draft` or `status: planned` until contract files exist on disk.

## 4. Logical Database Design & ERD Rules (`data-events`)

Keep `data-events` strictly logical and storage-agnostic (zero SQL DDL, zero DB engine selection, zero ORM DSL or migration CLI commands):

- **Data Topology Profile:** Select one profile in the Markdown body (`monolith-sql`, `hybrid-sql-cache`, `polyglot-nosql`, or `distributed-microservices`). Under `distributed-microservices`, explicitly assign per-context data ownership and forbid cross-service foreign keys or shared write tables; reference foreign contexts via opaque IDs, contracts, or events. Specify `strong` vs. `eventual` consistency and idempotency/outbox expectations (`idempotencyKey`, transactional outbox, replay-safe handling) tied to `REQ-*` and `EVT-*`.
- **Entities & Attributes:** Use domain `camelCase` names with logical types (`identifier`, `string`, `integer`, `decimal(money)`, `boolean`, `timestamp(UTC)`, `enum(...)`), requiredness, uniqueness/value invariants, and PII/privacy classification.
- **Relationships & Cardinality:** Model `1:1`, `1:N`, and `M:N` relationships explicitly in a Mermaid `erDiagram` and relationship table (name M:N join concepts carrying attributes). Distinguish ownership vs. loose references and record business deletion semantics (cascade, restrict, anonymize, or archive) without SQL syntax.
- **Direct RBAC (`users` ↔ `permissions`):** Model direct user-to-permission grants (`N:N` via an explicit grant carrying metadata such as `grantedBy`, `grantedAt`, or scope; e.g., an `isSuperAdmin` flag on `User` alongside `User` ↔ `Permission`). Add role/group indirection only when `REQ-*` requires reusable bundles.
- **Localized Entity + Translation Modeling:** Split locale-independent parent metadata (e.g., `Article`, `Locale` with a single-default-locale invariant) from localized child records keyed by `(parentEntity, locale)` (e.g., `ArticleTranslation`). When both parent and child carry status (e.g., `Article`/`ArticleTranslation`, `MenuItem`/`MenuItemTranslation`), define authoritative status ownership and legal cross-entity states upfront to prevent status drift.
- **State Transitions & Archetypes:** Document legal state transitions, guards, and terminal states; separate mutable entities from immutable append-only audit/ledger/event records.
- **3-Way Boundary Handoff:** `ba` defines _what_ data, relationships, invariants, and state transitions exist; `system-design` selects storage engine(s) and service boundaries; backend persistence (`sql-schema`) maps the logical ERD into physical tables, constraints, indexes, and migrations.

## 5. Verification Note

- In repos whose `zealakit.json` declares `"disciplines": ["product"]`, validate specs with `zealakit check --json` (or `pnpm zealakit:dev -- check --json` while monorepo-only).
- In pure non-code folders without `zealakit.json`, review required sections, unique IDs, `Given/When/Then` coverage, and Fact/Assumption tags manually against the template before handoff.
