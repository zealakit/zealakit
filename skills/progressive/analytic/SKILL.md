---
name: analytic
description: Produce structured PRD, logical ERD, and domain event contracts under docs/product/ using the core ba discipline.
---

# Analytic Specification (`analytic`)

Delegate domain specification rules to the bundled `ba` skill (`skills/disciplines/product/ba/SKILL.md`).

## Inputs & Outputs

- **Inputs:** `docs/product/brd.md` or user idea.
- **Outputs:** `docs/product/prd.md` (`docType: prd`) and `docs/product/data-events.md` (`docType: data-events`).

## Rules

1. Assign unique `REQ-*`, `NFR-*`, and `EVT-*` identifiers.
2. Include `Given / When / Then` acceptance criteria for every core `REQ-*`.
3. Keep `data-events.md` strictly logical and storage-agnostic (Mermaid `erDiagram`, Data Topology Profile, state transitions).
4. Validate in code repos declaring `"disciplines": ["product"]` via `zealakit check --json`.
