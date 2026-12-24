---
name: plan
description: Produce a phased implementation plan (docs/product/plan.md) combining system-design readiness rubric and dry-run blueprint.
---

# Analytic Planning (`plan`)

Compose `system-design` (6-dimension readiness rubric) with dry-run scaffolding preview (`zealakit create --dry-run --json` when `@zealakit/pack-coding` is installed).

## Inputs & Outputs

- **Inputs:** `docs/product/brd.md`, `docs/product/spec.md`, optional `docs/product/uxui-spec.md`.
- **Outputs:** `docs/product/plan.md` (`docType: plan`) — `## Executive Contract` (`<= 30` lines) + `## Phases & Tasks`.

## Rules

1. Read only the `<= 30`-line Executive Contract headers of input docs first; open full sections selectively.
2. Score non-prototype architectures against the 6-dimension rubric from `system-design`.
3. Sequence phases with exact file boundaries, acceptance criteria, spec-to-diff convergence targets, and verification commands.
4. Keep changes YAGNI and stdlib-first; do not add dependencies or abstractions without a verified requirement.
5. Pause at the Pre-Scaffold Approval Gate before invoking `@zealakit/pack-coding` (`create` / `add`).
