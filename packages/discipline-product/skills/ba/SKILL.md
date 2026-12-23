---
name: ba
description: >-
  Structured business analysis and functional documentation specialist for PRDs, data dictionaries, and domain/analytics event contracts with stable REQ/NFR/EVT IDs, Given/When/Then criteria, and Fact vs. Assumption separation.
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
- **Negative / Security Test Coverage:** In the Traceability Matrix, include at least one negative or abuse-case test entry for every core `REQ-*` touching untrusted input, authentication/permissions, or file paths (or state an explicit rationale when inapplicable).
- **Strict Fact vs. Assumption Separation:**
  - `[FACT source=<repo-path|user-input>]` — verified directly from codebase inspection or user statement.
  - `[ASSUMPTION owner=@handle]` — inferred default awaiting confirmation.
  - `TBD(@handle)` — explicit unresolved question with an assigned owner.
  - Never leave bare `TBD` or `TODO` markers without an owner handle.
- **Cross-Grounding:** Reference existing API/schema/contract paths under `contracts:` in frontmatter. Mark unbuilt docs `status: draft` or `status: planned` until contract files exist on disk.

## 4. Verification Note

- In repos whose `zealakit.json` declares `"disciplines": ["product"]`, validate specs with `zealakit check --json` (or `pnpm zealakit:dev -- check --json` while monorepo-only).
- In pure non-code folders without `zealakit.json`, review required sections, unique IDs, `Given/When/Then` coverage, and Fact/Assumption tags manually against the template before handoff.
