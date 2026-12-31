---
name: uxui
description: >-
  UI-kit-agnostic, code-oriented UX/UI specification specialist for web, desktop, and mobile interfaces. Supports 3 surface modes (operate/read/showcase), 2-tier ux-system + ux-spec docs, Greenfield visual grilling, and Refine audits preserving incumbent tokens and copy. Never generates design-tool files.
---

# Code-Oriented UX/UI Specification (`uxui`)

Produce code-ready UX/UI specifications consumable directly by frontend implementation. Never generate Figma, Draw.io, Excalidraw, Sketch, or wireframe image files. Read [reference.md](reference.md) before authoring or refining any UI spec or surface.

## 1. Workflow Mode Detection (0 Extra Turns)

Inspect the target repository before asking questions:

- **Greenfield** (empty folder, pure non-code workspace, or untouched starter scaffold; stock framework/Tailwind defaults do not count as an incumbent design):
  - Allocate **1 combined MCQ** inside the shared 4–6 MCQ pre-scaffold intake (or **2 MCQs** when `uxui` runs standalone) covering **visual style/aesthetic direction** and **color palette + theme polarity** (light/dark/system, WCAG AA contrast).
  - Infer `surfaceMode` as an editable `[ASSUMPTION owner=@handle]`, then author `docs/product/design-system.md` (`docType: ux-system`) and feature `ux-spec` docs.
- **Refine** (existing feature screens, custom CSS/theme tokens such as `--color-*`/`--surface-*`/project prefix, or incumbent `DESIGN.md`):
  - Skip style/palette grilling. Preserve incumbent tokens, theme selector (`data-theme` vs. `html.dark` vs. native theme provider), UI kit, and localization keys.
  - Run the Focused Refine Audit Checklist in [reference.md](reference.md) and tag extracted baseline facts with `[FACT source=<relative-path>]`.
- **Redesign** (only when the user explicitly asks to replace the visual system; ask 1 disambiguating MCQ if an existing-app request like "modernize this page" is ambiguous).

## 2. Three Surface Modes (Per Surface / Route, Not Per Repo)

Assign `surfaceMode` per route or coherent flow so hybrid repos (e.g., landing + docs + CMS) stay consistent:

- **`operate`** _(default for apps, dashboards, CMS, forms)_: task-first entry, restrained single sans family, fixed `rem` scale, dense scanability, 150–250ms state-only motion.
- **`read`** _(docs, articles, guides)_: 65–75ch prose measure, clear heading hierarchy, calm reading contrast.
- **`showcase`** _(merged Persuade + Experience for landing, portfolio, product showcases)_: earned display pairing, clear focal hierarchy, single authored reveal moment.

## 3. 2-Tier Spec Split & UX Priority Tie-Breaker

- **Tier 1 — `ux-system`** (`templates/ux-system.md`, default path `docs/product/design-system.md`, or `docs/product/design-system-<app>.md` in multi-frontend monorepos): global semantic tokens (CSS custom properties, Tailwind tokens, or native theme tokens), default `surfaceMode`, craft-floor commitments, and accessibility baseline.
- **Tier 2 — `ux-spec`** (`templates/ux-spec.md`): per-surface slot map, mode-aware state matrix (`operate`: 8 states; `read`/`showcase`: 4 core states or explicit `N/A — <reason>`), keyboard/ARIA, and localization-mapped microcopy. References Tier 1 via `designSystem:` in frontmatter (or omits `designSystem:` and includes inline `## Design Tokens` for single-surface apps).
- **UX Priority Tie-Breaker:** `Accessibility & Contrast > Task Clarity & Feedback > Mode Fit > Visual Polish`.

## 4. UI-Kit-Agnostic Slot Map & Anti-Hallucination

Map slots directly to the workspace's actual UI stack — never suggest installing `@zealakit/*` in non-Zealakit projects:

- **`shadcn-ui` / `shadcn-vue` / `nuxt-ui` / `mui` / `antd`:** map to the library's existing wrapper components and theme token file (`src/components/ui/*`, theme provider, or framework equivalent).
- **Plain Tailwind / custom CSS:** map to semantic CSS custom properties / Tailwind theme tokens and local reusable components.
- **React Native / Expo:** map to `ScreenShell`, safe-area/modal primitives, and `StyleSheet` or `nativewind` tokens (exclude web DOM primitives).
- **Tauri v2 WebView:** map to the hosted web UI stack while noting native window/titlebar/drag-region shell boundaries explicitly.
- **Pure non-code Markdown handoff:** describe semantic slots and responsibilities cleanly with zero package-install prescriptions.
- **Only when `@zealakit/*` is already active in the workspace:** map across its layers (runtime engine, headless primitives verified against the live catalog, styled wrappers, and `app-local` slots) and use its `--zl-*` namespace only if already adopted.
- Mark every non-library widget explicitly as `app-local`.
- **Handoff Regression Tests:** Every `ux-spec` handoff must specify static/component regression tests for untrusted-content rendering, URL inputs, and overlay/focus boundaries (or state an explicit rationale when inapplicable).

## 5. Verification Boundary

- In repos whose `zealakit.json` declares `"disciplines": ["product"]`, validate specs with `zealakit check --json` (or `pnpm zealakit:dev -- check --json` while monorepo-only). Frontmatter `primitives:` is optional; catalog validation runs only for entries starting with `@zealakit/` when a Zealakit catalog is registered.
- In non-Zealakit repos or pure non-code folders without `zealakit.json`, execute the manual checklist in [reference.md](reference.md).
- Subjective craft-floor, UX priority, and microcopy rules remain human/agent review criteria (zero static CSS/TSX lint rules).
