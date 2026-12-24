---
name: plan
description: Produce a phased implementation plan (docs/product/plan.md) combining system-design readiness rubric and dry-run blueprint.
---

# Analytic Planning (`plan`)

Compose `system-design` (6-dimension readiness rubric) with dry-run scaffolding preview (`zealakit create --dry-run --json` when `@zealakit/pack-coding` is installed).

## Inputs & Outputs

- **Inputs (adaptive discovery):** Discover available docs under `docs/product/` (`brd.md`, `spec.md`, optional `prd.md`, `data-events.md`, `gdd.md`) and 0, 1, or multiple UX/UI specs (`uxui-spec.md`, `uxui-spec-*.md`, `docs/product/uxui/*.md`). Record missing inputs as explicit `[ASSUMPTION]` items instead of failing.
- **Outputs:** Primary `docs/product/plan.md` (`docType: plan`) — `## Executive Contract` (`<= 30` lines) + `## Phases & Tasks` — plus optional `docs/product/plan-<workstream>.md` breakdowns when scope warrants splitting.

## Rules

1. **Progressive loading & token economy:** Read only `<= 30`-line `## Executive Contract` headers first; open full sections/slices selectively, cap verbose logs unless `--verbose`/`--json`, and run zero-LLM dry-runs/checks before model passes.
2. **Architecture trade-offs:** Score non-prototype designs on the 6-dimension `system-design` rubric; state why alternatives (e.g., extra services, queues, new dependencies) were kept or rejected.
3. **Convergence & sequencing:** List exact file boundaries, rollback strategy, acceptance criteria mapped to `REQ-*`, and deterministic verify commands per phase.
4. **YAGNI & failure-loop pivot:** Keep changes minimal and stdlib-first. If `--last-errors` reports a `>= 3x` repeated error, stop retrying and switch strategy.
5. **Security & Approval Gate:** Refuse silent installs/config edits and pause at the Pre-Scaffold Approval Gate before invoking `@zealakit/pack-coding`, `@zealakit/pack-multimedia`, or `@zealakit/pack-3d`.
