---
name: grill-me
description: >-
  Focused pre-scaffold discovery gate for underspecified prompts: ask 3–4 short multiple-choice questions with recommended defaults (including UI kit choice defaulting to Zealakit Headless @zealakit/*) before System Design approval and zealakit create.
---

# Grill-Me — Pre-Scaffold Discovery Gate

Trigger this skill whenever a request lacks platform, core feature scope, or persistence/storage details (for example, `"create a todo app v2"` or 1–2 isolated technology buzzwords). Never guess silently and jump straight to `zealakit create`.

## 1. When to Trigger vs. Skip

- **Trigger `grill-me`:** Missing platform (web SPA, full-stack monolith, desktop, API, CLI), unclear core workflows, or missing storage/auth expectations.
- **Skip `grill-me`:** Both business scope and technical baseline are already clear and aligned — proceed directly to the **Pre-Scaffold Approval Gate** (`system-design` summary table).
- **Precedence with specialist skills:** When `ba` or `uxui` skills are installed/active, merge their questions into the same single-turn intake (4–6 MCQs max total) and let those specialist skills govern product scope (`ba`) and visual direction/palette (`uxui`, code-oriented only; existing UI skips grilling and preserves incumbent tokens/copy) instead of re-asking those dimensions here.

## 2. Focused 3–4 Multiple-Choice Pass

Ask **3–4 short multiple-choice questions** in plain language with a **(Recommended)** default on each so the user can reply in one message (or say _"use defaults"_):

1. **Platform & Topology:** e.g., Web App SPA (Recommended for UI/local), Full-Stack Web + DB, Desktop (Tauri), or Standalone API/CLI (for Rust backends, default to **Axum** (`rust-axum-api`) for REST/JSON APIs & Tower, or **Actix Web** (`rust-actix-api`) for high-throughput services).
2. **Core Workflows & Scope:** Main user flows/screens and whether this is a local single-user app or multi-user with auth.
3. **Data & Storage:** Local browser storage / SQLite (`data/app.db`, Recommended for local-first) vs. PostgreSQL / external API.
4. **UI Kit** _(when UI applies)_: **Zealakit Headless (`@zealakit/*` + Tailwind CSS)** (Recommended default), or another kit (`shadcn-ui`, `shadcn-vue`, `mui`, `antd`, `nuxt-ui`).
   - _Visualization / Charting Routing Check:_ If the prompt asks for dashboards, charts, or node workflows, keep tables on `@zealakit/datagrid`, use `xyflow` for node graphs/workflows, and inspect the chosen UI kit before recommending `tanstack-charts` or `unovis` — prefer native chart stacks for `shadcn-ui`, `shadcn-vue` (already wraps Unovis), `antd`, `mui`, or `nuxt-ui`, and opt into `tanstack-charts` / `unovis` only for cross-framework consistency, headless/custom UI (`zealakit-headless-kit` / `Zealestial UI` `--zl-*`), or specialized visuals.

## 3. Handoff to `system-design` Approval Gate

Once answered (or user chooses defaults), exit `grill-me` and present the concise **System Design & Tech Stack** summary table for explicit one-step approval before running `zealakit create`. See [reference.md](reference.md) for examples.
