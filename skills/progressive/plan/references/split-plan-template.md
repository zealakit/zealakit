# Split Plan Templates (`docs/product/plan.md` + `docs/product/plans/`)

Lazy-loaded reference for `skills/progressive/plan/SKILL.md`.

## Master Index (`docs/product/plan.md`)

````markdown
---
schemaVersion: 1
docType: plan
id: DOC-PLAN-MASTER
title: Master Implementation Plan
status: draft
---

## Executive Contract

- Goal: <one-line scope>
- Topology & Stack: <single | monorepo | polyrepo, key tech>
- Constraints & Non-Goals: <hard boundaries>
- Exit Gate: <primary verify command(s)>

## Dependency Graph

```mermaid
flowchart LR
    P01["01: Architecture"] --> P02["02: Backend"]
    P01 --> P03["03: Frontend"]
    P02 --> P05["05: Security & QA"]
    P03 --> P05
```

## Child Plans

| Order | File                                             | Owner    | Dependencies | Status  |
| :---: | :----------------------------------------------- | :------- | :----------- | :-----: |
| `01`  | [01-architecture.md](./plans/01-architecture.md) | `@owner` | —            | `draft` |
| `02`  | [02-backend.md](./plans/02-backend.md)           | `@owner` | `01`         | `draft` |

## Phases & Tasks

Follow child plans under `docs/product/plans/` in dependency order.
````

## Child Plan (`docs/product/plans/01-<workstream>.md`)

Omit `## Executive Contract` in child plans; link back to `../plan.md`. Use 2-3 digit order prefixes and kebab-case names (`<order>-<workstream>.md` or `<order>-<workstream>-<part>.md`).

```markdown
---
schemaVersion: 1
docType: plan
id: DOC-PLAN-01-ARCHITECTURE
title: Architecture Workstream
status: draft
---

- **Owner:** `@owner`
- **Dependencies:** —
- **File Boundaries:** `packages/sdk/`, `internal/core/`
- **Master Plan:** [../plan.md](../plan.md)

## Phases & Tasks

1. <concrete task mapped to REQ-*>

## Verification & Exit Gate

- Command: `<exact verify command>`
- Done when: <measurable pass criteria>
```
