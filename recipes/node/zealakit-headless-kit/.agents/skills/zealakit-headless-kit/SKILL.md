---
name: zealakit-headless-kit
description: Pre-packaged opt-in beta bundle (unofficial, subject to refinement) of Zealakit's 10 general client headless UI primitives on @zealakit/ui-engine.
---

# Zealakit Headless UI Kit (Beta)

> **Beta / Unofficial:** `zealakit-headless-kit` (`Zealakit Headless (beta)`) is an unofficial beta release and is subject to refinement. Prefer explicit user confirmation before adopting it in production projects.

## Included Primitives

This bundle pulls in `@zealakit/ui-engine`, framework-specific Lucide icons (`lucide-react`, `lucide-vue-next`, or `lucide-svelte`), and all 10 general client headless UI primitives (with matching React, Vue, or Svelte framework adapters):

- `zealakit-overlay` — `Popover`, `Tooltip`, `Dialog`, `ContextMenu`
- `zealakit-notice` — `Alert` and `Toast` (kept decoupled from `overlay`)
- `zealakit-omniselect` — `NativeSelect` and `Select` as separate entrypoints
- `zealakit-disclosure` — `Accordion` and `Collapsible`
- `zealakit-toggle` — `Switch`, `ToggleButton`, and `ToggleGroup`
- `zealakit-progress` — `ProgressBar`, `ProgressCircle`, and `Stepper`
- `zealakit-treeview` — hierarchical tree state, selection, roving keyboard nav, and DnD
- `zealakit-pattern-input` — OTP, mask, and currency inputs
- `zealakit-chrono` — `@zealakit/chrono-*` (`calendar`) + `@zealakit/chrono-picker-*` (`date-picker`, `time-picker`, `datetime-picker`, with range variants; uses `@zealakit/ui-engine` directly without `@zealakit/overlay`)
- `zealakit-datagrid` — headless data table state (sort, filter, group, pagination, virtualization)

## Starter Components in `components/ui/`

Ready-to-use, shadcn-style starter UI components (wired with Lucide icons) are generated under `src/components/ui/` (or `app/components/ui/` in Nuxt), while the `cn` helper lives in `src/lib/utils/cn.ts` (`app/lib/utils/cn.ts` in Nuxt) and is re-exported from the `utils` barrel (`@/lib/utils`, `$lib/utils` in SvelteKit, `~/lib/utils` in Nuxt) — **never** in `components/ui/cn.ts`:
- **React / Next / Astro-React:** `.tsx` components (`button.tsx`, `input.tsx`, `checkbox.tsx`, `radio-group.tsx`, `overlay.tsx`, `notice.tsx`, `native-select.tsx`, `select.tsx`, `disclosure.tsx`, `switch.tsx`, `toggle-button.tsx`, `progress-bar.tsx`, `progress-circle.tsx`, `stepper.tsx`, `treeview.tsx`, `pattern-input.tsx`, `calendar.tsx`, `date-picker.tsx`, `time-picker.tsx`, `datetime-picker.tsx`, `datagrid.tsx`, plus barrel `index.ts`; `"use client";` on interactive `.tsx` wrappers for Next.js, `kebab-case` filenames, `type` aliases over `interface`, importing `cn` from `@/lib/utils`).
- **Vue / Nuxt:** `.vue` SFCs (`button.vue`, `input.vue`, `checkbox.vue`, `radio-group.vue`, `overlay-dialog.vue`, `notice-alert.vue`, `notice-toaster.vue`, `native-select.vue`, `select.vue`, `disclosure-accordion.vue`, `switch.vue`, `toggle-button.vue`, `progress-bar.vue`, `progress-circle.vue`, `stepper.vue`, `treeview.vue`, `pattern-input.vue`, `calendar.vue`, `date-picker.vue`, `time-picker.vue`, `datetime-picker.vue`, `datagrid.vue`, plus barrel `index.ts`; importing `cn` from `@/lib/utils` in Vue or `~/lib/utils` in Nuxt).
- **Svelte:** `.svelte` Svelte 5 components (`button.svelte`, `input.svelte`, `checkbox.svelte`, `radio-group.svelte`, `overlay-dialog.svelte`, `notice-alert.svelte`, `notice-toaster.svelte`, `native-select.svelte`, `select.svelte`, `disclosure-accordion.svelte`, `switch.svelte`, `toggle-button.svelte`, `progress-bar.svelte`, `progress-circle.svelte`, `stepper.svelte`, `treeview.svelte`, `pattern-input.svelte`, `calendar.svelte`, `date-picker.svelte`, `time-picker.svelte`, `datetime-picker.svelte`, `datagrid.svelte`, plus barrel `index.ts`; importing `cn` from `$lib/utils`).
- **CSS-aware styling (`cn` + `cva`):**
  - **Tailwind CSS:** `lib/utils/cn.ts` combines `clsx` + `tailwind-merge`; components use `cva` (`VariantProps`) and Tailwind utility classes (`data-[state=open]`, `data-[disabled]`).
  - **UnoCSS:** `lib/utils/cn.ts` uses `clsx` (no `tailwind-merge`); components use `cva` (`VariantProps`) and UnoCSS utility classes.
  - **Sass:** `lib/utils/cn.ts` uses `clsx`; components pair semantic/BEM classes (`zk-button`, `zk-button--default`, …) with `headless-ui.scss` (SCSS variables & nesting).
  - **No CSS library:** `lib/utils/cn.ts` uses `clsx`; components use `cva` (`VariantProps`) with semantic/BEM classes (`zk-button`, `zk-button--default`, …) and a lightweight `headless-ui.css` stylesheet targeting `data-*` attributes.

## 3-Layer Taxonomy & Lean Alternative

1. **Runtime Engine (`zealakit-ui-engine`):** Shared page-wide runtime kernel (`@zealakit/ui-engine`).
2. **Headless Primitives (`zealakit-{overlay,notice,omniselect,disclosure,toggle,progress,treeview,pattern-input,chrono,datagrid}`):** Unstyled behavioral packages (freely combinable with any UI kit).
3. **Styled UI Wrappers (`zealakit-ui-base` / `zealakit-headless-kit`):** Styled starter wrappers under `<srcDir>/components/ui/` — including 8 zero-primitive base components (`button`, `input`, `textarea`, `checkbox`, `radio-group`, `badge`, `card`, `field-error`) plus `dialog`/`sheet` (on `overlay`) and `toast` (on `notice`).
   - Prefer `zealakit-ui-base` + only the needed primitives for lean bundles; use `zealakit-headless-kit` when you want all 10 primitive families pre-installed.
   - On non-Nuxt templates, CLI-owned exports live in `components/ui/zealakit.generated.ts` (re-exported once from `components/ui/index.ts`; place custom app-local widgets like `keyword-input`, `pagination`, or `rich-text-editor` in `index.ts`). On Nuxt, no barrel files are emitted so auto-imports stay clean.

## Architectural & Opt-In Rules

- **Cannot coexist with competing third-party UI kits (`conflictsWith`):** `zealakit-headless-kit` and `zealakit-ui-base` conflict with `shadcn-ui`, `shadcn-vue`, `nuxt-ui`, `mui`, and `antd` (and with each other). When pairing with a third-party UI kit, add only raw headless primitive recipes directly.
- **Granular alternatives remain available:** Teams that only need one or two primitives can add `zealakit-ui-base` + individual `zealakit-*` recipes via `zealakit add <id>` instead of the full bundle.
- **Specialized recipes stay separate:** Heavy or domain-specific packages (`zealakit-quill`, `zealakit-quill-viewer`, `zealakit-pdf`, `zealakit-media`, `zealakit-css-doctor`) are intentionally excluded from this bundle—opt into them individually only when needed.
- Follow each bundled primitive's dedicated `.agents/skills/zealakit-*/SKILL.md` for its component boundaries and framework notes.
