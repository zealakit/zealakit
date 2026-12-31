---
name: project-structure
description: >-
  Defines Nuxt app/ layout, pages vs layouts, feature examples, and where
  recipe files live under app/. Use when adding pages, placing components,
  naming files, or answering “where does this belong?”.
---

# Project structure

Opinionated Nuxt layout with **site / entry / console** areas (like Next route groups) and clean blank pages ready for real features.

**Naming hard rule:** custom source **file and folder** names use **kebab-case** (including `.vue`). Vue component **identifiers** use **PascalCase**. Keep Nuxt-reserved names (`app.vue`, `nuxt.config.ts`, `pages/`, `layouts/`, `server/api/*.get.ts`, …).

Aliases (Nuxt defaults — `srcDir` is `app/`):

- `~/` and `@/` → `app/*`

Do **not** add a top-level `src/` folder; it conflicts with Nuxt’s meaning of source dir.

## Root

```
project/
├── app/                 # Vue app + recipe kernel (official srcDir)
├── i18n/                # @nuxtjs/i18n (locales + optional i18n.config)
├── server/              # Nitro server (api, routes, …)
├── public/
├── nuxt.config.ts
└── package.json
```

## `i18n/`

| Path | Role |
| --- | --- |
| `i18n/locales/en.ts` / `vi.ts` | Lazy locale loaders (`defineI18nLocale`) nesting JSON namespaces |
| `i18n/locales/<lang>/*.json` | Namespaces: `common`, `action`, `field`, `message` |

Use `$t('common.…')` / `useI18n()`, and `useLocalePath()` for in-app links. See the `nuxt` skill.

**Namespace boundary (hard gate):** Do **NOT** dump `field` keys (form labels, placeholders, column headers, filter/attribute names, entity/stat labels) into `common` to "save files" or "keep things flat." Keep `common` strictly for shared cross-surface primitives (app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` for verbs/buttons, and `message` for validation errors, toasts, and confirmations; omit `field` (create-on-demand, no `.gitkeep`) when zero fields exist. Do not reintroduce the fixed legacy FE "everything in `common`" regression.

## `app/` tree

```
app/
├── app.vue
├── assets/
│   └── css/main.css
├── layouts/
│   ├── default.vue      # site
│   ├── entry.vue        # auth entry
│   └── console.vue      # authenticated console
├── pages/
│   ├── index.vue
│   ├── about-us.vue
│   ├── auth/login.vue | sign-up.vue | forgot-password.vue
│   └── console/index.vue
├── components/
│   └── ui/                   # UI kit primitives (recipes)
├── composables/              # Shared logic (`use-*.ts`)
├── lib/                      # apis / constants / utils / schemas (recipes)
└── stores/                   # Pinia / state (recipes)
```

## Placement

| Need | Put it |
| --- | --- |
| New URL / screen | `app/pages/…` + `definePageMeta({ layout })` |
| App chrome for many pages | `app/layouts/<name>.vue` |
| Auto-imported UI widget | `app/components/…` |
| Shared logic | `app/composables/use-*.ts` |
| Copy / locale JSON | `i18n/locales/<lang>/` (same keys in every language) |
| HTTP API | `server/api/…` |
| Constants / apis / utils from recipes | `app/lib/…` (`@/lib/…` or `~/lib/…`) |
| Pinia / stores from recipes | `app/stores/…` |
| UI kit primitives from recipes | `app/components/ui/…` |

## Anti-patterns

| Don’t | Do |
| --- | --- |
| Add top-level `src/` | Keep everything under `app/` + `server/` + `i18n/` |
| Invent `src/pages/` | Use `app/pages/` |
| Put copy under `app/assets/locales/` | Use `i18n/locales/` with `@nuxtjs/i18n` |
| Hardcode `/vi/...` in `NuxtLink` | `useLocalePath()` / `$localePath` |
| PascalCase filenames | kebab-case files |
| Force a shared shell when UIs diverge | Keep pages independent |
| Import recipe UI via deep vendor paths | `@/components/ui/button` (or Nuxt auto-import) |
| Business logic or API calls inside `app/layouts/*.vue` | Keep layouts pure chrome; put logic in composables and pages |
| Fat `server/api/*` handlers with inline DB/ORM queries | Keep Nitro handlers thin and delegate business rules/persistence to `server/utils/` |
| `interface` for models/props by default | Prefer `type` aliases (`interface` only for declaration merging) |
| Dump layouts or multi-screen views in one feature folder | Keep app chrome in `app/layouts/`, routes in `app/pages/`, and domain logic in `app/composables/` |

## Feature Scaling, `as const` Constants & Dependency Rules

- **Clean blank start:** No dummy `feature-a` / `feature-b` pages ship in the blank template. Add real routes in `app/pages/<feature>/` and feature-specific modules under `app/features/<feature>/` (`components/`, `composables/`, `constants/`, `types/`, `utils/` only when needed).
- **Constants-First (`as const`) Rule:** Define fixed option lists, statuses, and enums as `as const` arrays or objects in `app/lib/constants/` or `app/features/<feature>/constants/`, and derive `type` aliases (`export type Priority = (typeof PRIORITIES)[number]`) instead of duplicating raw string unions.
- **Clean Naming & Scaling (~200–250 lines):** Use specific `kebab-case` filenames; ban vague `-helpers.ts` or `misc/` catch-alls. Split files exceeding ~200–250 lines into focused sub-modules.
- **Dependency Direction:** Keep `app/lib/` free of feature or UI imports, keep `app/layouts/` free of business logic, and keep features decoupled from unrelated features.
