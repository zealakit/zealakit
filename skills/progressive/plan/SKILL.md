---
name: plan
description: Single or split plan (docs/product/plan.md + docs/product/plans/<order>-<workstream>.md) with rubric and dry-run blueprint.
---

# Analytic Planning (`plan`)

Compose `system-design` rubric + dry-run preview (`zealakit create --dry-run --json` when `@zealakit/zlk-pack-coding` is installed).

## Inputs & Outputs

- **Inputs (adaptive):** Available `docs/product/{brd,spec,prd,data-events,gdd}.md` + 0..N `uxui-spec*.md` / `docs/product/uxui/*.md`. Missing optional docs → `[ASSUMPTION]`.
- **Single mode (small tasks):** `docs/product/plan.md` (`docType: plan`, `## Executive Contract` `<= 30` lines + `## Phases & Tasks`).
- **Split mode (default for multi-workstream):**
  - Master `docs/product/plan.md`: `## Executive Contract` (`<= 30` lines), dependency graph, child links.
  - Child `docs/product/plans/<order>-<workstream>.md` (kebab-case; `<order>-<workstream>-<part>.md` if large): owner, deps, file boundaries, verify commands, exit gate (no duplicated master contract).
  - Starter: `zealakit plan --init --split --json`. Templates: [references/split-plan-template.md](references/split-plan-template.md).

## Rules

1. Read `<= 30`-line `## Executive Contract` headers first; slice reads, cap logs (unless `--verbose`/`--json`), run zero-LLM dry-runs first.
2. Score non-prototype designs on the 6-dimension `system-design` rubric; justify kept/rejected alternatives.
3. Per phase: exact file boundaries, rollback, `REQ-*` acceptance criteria, deterministic verify commands.
4. Keep changes minimal/stdlib-first. If `--last-errors` flags a `>= 3x` repeated error, stop retrying and pivot.
5. Never silently install/edit configs; pause at Pre-Scaffold Approval Gate before calling `@zealakit/zlk-pack-{coding,multimedia,3d}`.
