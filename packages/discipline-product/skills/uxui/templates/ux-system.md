---
schemaVersion: 1
docType: ux-system
id: UX-SYS-01
title: Product Design System Baseline
status: draft
surfaceMode: operate
---

# Product Design System Baseline

## Surface Mode & Visual Direction

- Default `surfaceMode`: `operate` (override per feature `ux-spec` for `read` or `showcase` routes).
- Aesthetic direction: `[ASSUMPTION owner=@author]` Calm utilitarian interface with restrained accent usage.
- Theme polarity: Light and dark themes verified independently (`[FACT source=user-input]`).

## Design Tokens

*(Use neutral semantic CSS custom properties, Tailwind theme tokens, or your project's existing namespace; keep `--zl-*` only when the workspace already adopts Zealakit tokens.)*

| Token | Light | Dark | Role |
| :--- | :--- | :--- | :--- |
| `--surface-canvas` | `#ffffff` | `#0f172a` | Primary app canvas |
| `--surface-muted` | `#f8fafc` | `#1e293b` | Sidebars, panels, secondary surfaces |
| `--text-primary` | `#0f172a` | `#f8fafc` | Primary text (`>= 4.5:1` contrast) |
| `--accent-primary` | `#2563eb` | `#60a5fa` | Primary action, selection, active state |

## Component & Layer Conventions

- **UI Kit / Wrapper Layer:** Map to the project's actual library (e.g., `shadcn-ui`, `shadcn-vue`, `nuxt-ui`, `mui`, `antd`, plain Tailwind, React Native/Expo, or Tauri v2 WebView). Omit package prescriptions for pure non-code handoffs.
- **Token Source:** Reference the project's stylesheet, Tailwind config, or native theme file (add optional `contracts:` in frontmatter once it exists).
- **App-Local Slots:** Page shells, layouts, and custom feature widgets marked explicitly as `app-local`.
- **Optional Zealakit Primitives:** Populate `primitives:` in frontmatter only when the workspace uses `@zealakit/*` packages.

## Craft Floor & Microcopy Rules

- Apply universal craft floor from `uxui/reference.md` (no nested cards, single elevation, vector icons only, no modal-as-first-thought, overlays escape clipping ancestors).
- Map all copy to workspace localization keys (`common`, `action`, `field`, `message`) with 2–4 word verb+object buttons and actionable error recovery.

## Accessibility Baseline

- Text contrast `>= 4.5:1`; large text and control boundaries `>= 3:1` in both light and dark modes.
- Visible focus rings on all interactive controls; respect `prefers-reduced-motion`.
- Mobile touch targets `>= 44x44pt` (iOS) / `>= 48x48dp` (Android) with safe-area clearance.
