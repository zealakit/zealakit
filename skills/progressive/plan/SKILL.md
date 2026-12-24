---
name: plan
description: Produce a single or split implementation plan (docs/product/plan.md + docs/product/plans/<order>-<workstream>.md) with system-design rubric and dry-run blueprint.
---

# Analytic Planning (`plan`)

Compose `system-design` (6-dimension readiness rubric) with dry-run scaffolding preview (`zealakit create --dry-run --json` when `@zealakit/pack-coding` is installed).

## Inputs & Outputs

- **Inputs (adaptive discovery):** Discover available docs under `docs/product/` (`brd.md`, `spec.md`, optional `prd.md`, `data-events.md`, `gdd.md`) and 0, 1, or multiple UX/UI specs (`uxui-spec.md`, `uxui-spec-*.md`, `docs/product/uxui/*.md`). Record missing inputs as explicit `[ASSUMPTION]` items instead of failing.
- **Single-file mode (small tasks only):** One `docs/product/plan.md` (`docType: plan`) when the entire change fits in one subsystem and one pass (`## Executive Contract` `<= 30` lines + `## Phases & Tasks`).
- **Split mode (default for multi-workstream / production plans):**
  - `docs/product/plan.md` — master index (`docType: plan`) with `## Executive Contract` (`<= 30` lines), dependency graph, and links to child plans.
  - `docs/product/plans/<order>-<workstream>.md` (kebab-case, e.g. `01-architecture.md`, `02-backend.md`, `03-frontend.md`, `04-assets-3d.md`, `05-security-qa.md`; further split as `<order>-<workstream>-<part>.md` when large). Each child plan declares owner, dependencies, file boundaries, verify commands, and exit gate without duplicating the master `## Executive Contract`.
  - Starter command: `zealakit plan --init --split --json`. Templates: [references/split-plan-template.md](references/split-plan-template.md).

## Rules

1. **Progressive loading & token economy:** Read only `<= 30`-line `## Executive Contract` headers first; open full sections/slices selectively, cap verbose logs unless `--verbose`/`--json`, and run zero-LLM dry-runs/checks before model passes.
2. **Architecture trade-offs:** Score non-prototype designs on the 6-dimension `system-design` rubric; state why alternatives (e.g., extra services, queues, new dependencies) were kept or rejected.
3. **Convergence & sequencing:** List exact file boundaries, rollback strategy, acceptance criteria mapped to `REQ-*`, and deterministic verify commands per phase.
4. **YAGNI & failure-loop pivot:** Keep changes minimal and stdlib-first. If `--last-errors` reports a `>= 3x` repeated error, stop retrying and switch strategy.
5. **Security & Approval Gate:** Refuse silent installs/config edits and pause at the Pre-Scaffold Approval Gate before invoking `@zealakit/pack-coding`, `@zealakit/pack-multimedia`, or `@zealakit/pack-3d`.
