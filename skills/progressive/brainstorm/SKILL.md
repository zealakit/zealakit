---
name: brainstorm
description: Turn a rough software or game idea into docs/product/brd.md, spec.md, and optional gdd.md with an Executive Contract header.
---

# Analytic Brainstorm (`brainstorm`)

Compose `grill-me` (1-turn adaptive intake when underspecified) and `ba` (structured business analysis) to produce concise, file-based artifacts under `docs/product/`.

## Inputs & Outputs

- **Inputs:** User prompt or existing repository context.
- **Outputs:**
  - `docs/product/brd.md` (`docType: brd`) — `## Executive Contract` (`<= 30` lines) + `## Goals & Non-Goals`.
  - `docs/product/spec.md` (`docType: spec`) — `## Executive Contract` (`<= 30` lines) + `## Architecture`.
  - `docs/product/gdd.md` (`docType: gdd`, game projects only) — `## Executive Contract` (`<= 30` lines) + `## Core Loop`.

## Rules

1. Run 1 short clarification round only if problem, platform/topology, or storage is unclear.
2. Keep each artifact under `400` non-blank lines (hard ceiling `800`).
3. Mark verified facts `[FACT source=...]`, inferred defaults `[ASSUMPTION owner=@handle]`, and open items `TBD(@handle)`.
4. Hand off directly to `/zlk-uxui` or `/zlk-plan` by file path — never paste full doc bodies into chat.
