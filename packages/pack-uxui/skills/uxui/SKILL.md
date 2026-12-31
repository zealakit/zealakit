---
name: uxui
description: Text-only UX/UI specification, target-aware design tokens, and P0-P2 anti-slop linter for web, app (mobile/desktop), and game surfaces.
---

# UX/UI Craft & Design System Spec (`uxui`)

Output text-only Markdown specifications with an embedded `design-tokens` JSON fence (never HTML/image mockups by default). Pass `--target <web|app|game>` (default: `web`).

## Target Rules

- **`web`:** responsive breakpoints (`mobile`/`tablet`/`desktop`), WCAG AA `colors.pairs` (`body >= 4.5:1`, `ui >= 3.0:1`), typography scale & pairing rationale, `prefers-reduced-motion`.
- **`app` (mobile/desktop):** safe-area insets (`top`/`bottom`/`keyboard` avoidance), `>= 44x44px` hit targets, offline/reconnect & native gesture states, Dynamic Type scaling.
- **`game`:** title-safe HUD margins (`hudMarginPct`), diegetic vs HUD layer split, input-modality matrix (`pointer`/`touch`/`keyboard`/`gamepad`), modal focus-trap & restore, and **separate** `uiMotion` vs `worldFeedback` reduced-motion toggles.

## Multi-File Naming & Anti-Slop Audit (`P0`–`P2`)

- Generate: `zealakit uxui --target <web|app|game> --page <slug> --style <slug> --dir docs/product/uxui --init --json`
- Audit file or directory: `zealakit uxui --audit docs/product/uxui --strict --json` (`exit 3` on `P0`, or `P0`+`P1` with `--strict`).
- **P0:** Zero skipped heading levels (`h1 -> h2 -> h3`).
- **P1:** WCAG contrast, reduced motion (or split `uiMotion`/`worldFeedback` on `game`), `>= 44px` touch targets, no nested `<Card>`, target-specific safe-area/breakpoint/input-modality rules.
- **P2:** Replace `TBD`, `Lorem ipsum`, Inter-only defaults, and cliché purple-to-blue gradients with product rationale.
