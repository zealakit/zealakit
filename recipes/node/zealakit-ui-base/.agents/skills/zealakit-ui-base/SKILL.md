---
name: zealakit-ui-base
description: Zero-primitive styled base UI layer that scaffolds 8 HTML base components plus capability-mapped wrappers for only the installed @zealakit/* primitives.
---

# Zealakit UI Base

## 3-Layer Taxonomy

1. **Runtime Engine (`zealakit-ui-engine`):** Shared page-wide runtime (`@zealakit/ui-engine`), auto-injected by `dependsOn` when any interactive primitive is selected.
2. **Headless Primitives (`zealakit-{overlay,notice,omniselect,disclosure,toggle,progress,treeview,pattern-input,chrono,datagrid}`):** Unstyled behavioral packages — freely combinable with any UI kit (no `conflictsWith`).
3. **Styled UI Wrappers (`zealakit-ui-base`):** Zero-`@zealakit/*`-primitive styled starter layer owning `cva`, `clsx`, `lucide-*`, `lib/utils/cn.ts`, and 8 base HTML components (`button`, `input`, `textarea`, `checkbox`, `radio-group`, `badge`, `card`, `field-error`), plus capability-scoped wrappers strictly for the headless primitives installed in the project (`overlay` → `overlay`/`dialog`/`sheet`; `notice` → `notice`/`toast`; etc.).

## Barrel Ownership & App-Local Components

- On non-Nuxt templates, CLI-managed exports live in `<srcDir>/components/ui/zealakit.generated.ts` (do not edit manually; safe to regenerate on `zealakit add`), re-exported once from `<srcDir>/components/ui/index.ts`. Place custom/app-local widgets (`keyword-input`, `pagination`, `chip`, `rich-text-editor`) in `<srcDir>/components/ui/` and export them from `index.ts`.
- On Nuxt, no `app/components/ui/index.ts` or `zealakit.generated.ts` barrel is generated so Nuxt component auto-imports stay clean.

## Conflicts

- Do not combine `zealakit-ui-base` with `shadcn-ui`, `shadcn-vue`, `nuxt-ui`, `mui`, `antd`, or `zealakit-headless-kit`. When pairing with a third-party UI kit, add only the raw headless primitive recipes you need.
