---
name: project-structure
description: >-
  Opinionated SvelteKit layout and naming for this SPA. Use when adding routes,
  feature modules, layouts, shared UI, stores, or asking “where does this
  belong?”. Does not prescribe a UI kit, HTTP client, or validation library —
  those come from recipes.
---

# Project structure (SvelteKit)

SvelteKit uses **file-based routing** under `src/routes/`. Keep route files
thin: they only wire a path to a screen from `src/features/`.

**Naming hard rule:** all source **file and folder** names use **kebab-case**
(including `.svelte`). Component **identifiers** use **PascalCase** when
imported. Never `ProductCard.svelte` — use `product-card.svelte` and
`import ProductCard from "./product-card.svelte"`.

Path aliases: `@/*` → `src/*`, `$lib/*` → `src/lib/*` (SvelteKit built-in).

## When to apply

- Adding a route or screen
- Placing a component, composable, store, or API module
- Naming files and folders

Do **not** use this skill to choose a UI kit, HTTP client, or state library.

---

## Root

```
project/
├── static/                 # Static files copied as-is
├── src/                    # All application source
├── svelte.config.js
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## `src/` tree

```
src/
├── app.html                # SvelteKit HTML shell
├── app.d.ts                # App namespace + shared ambient types
├── routes/                 # File-based routing ONLY
│   ├── +layout.svelte      # Root: global CSS, providers
│   ├── +layout.ts          # SPA/SSR/prerender options
│   ├── (app)/              # Route group: authenticated console
│   │   ├── +layout.svelte  # Wires ConsoleLayout
│   │   ├── +page.svelte    # Overview screen
│   │   └── feature-a/
│   │       ├── +page.svelte
│   │       └── [id]/+page.svelte
│   └── (auth)/             # Route group: public entry
│       ├── +layout.svelte  # Wires EntryLayout
│       └── login/+page.svelte
├── features/               # Business features (screens + logic)
│   └── <feature>/
│       ├── list.svelte
│       ├── detail.svelte
│       ├── components/
│       ├── composables/    # *.svelte.ts when using runes
│       └── types/
├── layouts/                # App chrome shared by many routes
│   ├── console-layout/index.svelte
│   └── entry-layout/index.svelte
├── components/             # App-wide shared UI & UI primitives (`ui/`)
├── lib/                    # Non-UI kernel ($lib)
│   ├── apis/               # Remote API functions + models
│   ├── constants/          # ROUTES, APIS, LOCALES, STORAGE
│   └── utils/              # Pure helpers
├── composables/            # Cross-feature runes (*.svelte.ts)
├── stores/                 # Client/session UI state
├── configs/                # Route map, env, bootstrap
├── assets/locales/<lang>/  # Translation namespaces
└── styles/                 # Global styles / tokens
```

---

## Routes are thin

`src/routes/` holds only thin SvelteKit route entrypoints (`+page`, `+layout`, `+page.ts`, …) that render a single feature screen from `src/features/`.

- Inspect `package.json`, `svelte.config.js`, and an existing route file under `src/routes/` first to match the installed Svelte/SvelteKit version's idioms.
- Keep feature UI, business rules, and remote API calls out of `src/routes/` (put business/data logic in `src/lib/` and `src/features/<feature>/composables/`).
- Route paths come from `src/configs/routes.ts`, which composes `CONSTANTS.ROUTES` from `src/lib/constants/`.
- Use the project's SvelteKit navigation/state helpers rather than raw `window.location` mutations.
- Route groups `(app)` / `(auth)` do not affect the URL.

## Features

```
features/<feature>/
├── list.svelte
├── detail.svelte
├── components/
│   └── <widget>/index.svelte
├── composables/
│   └── use-<feature>-<thing>.svelte.ts
└── types/index.ts
```

- One feature must not import another feature's internals. Share through
  `components/`, `lib/`, or `stores/`.
- Feature screens are default-exported Svelte components (implicit default
  export from `.svelte`).

## Layouts

- `layouts/<name>-layout/index.svelte` = app chrome around multiple routes.
  Layouts render their child content slot/snippet only—no data fetching, form submit, or business logic.

## State and logic

| Need | Location |
| --- | --- |
| Cross-feature reactive logic | `src/composables/*.svelte.ts` |
| Global UI/session state | `src/stores/*.svelte.ts` |
| Feature-only logic | `src/features/<feature>/composables/` |
| API calls | `src/lib/apis/` + `CONSTANTS.APIS` |
| Pure helpers | `src/lib/utils/` |

Keep shared reactive modules in `.svelte.ts` files outside components (inspect existing files in `src/composables/` and `src/stores/` to match the installed Svelte version).

## Placement decision tree

1. Does it map to a URL? → thin file in `src/routes/`, screen in `features/`.
2. Used by one feature only? → `features/<feature>/components/`.
3. Wraps many routes (sidebar/header)? → `layouts/<name>-layout/`.
4. Reused across the app? → `components/<shared-widget>/`.
5. UI primitive? → `components/ui/`.
6. API/config/pure logic? → `lib/`.
7. Global UI state/session? → `stores/`.
8. Translation copy? → `assets/locales/` (namespace boundary hard gate: keep `common` for shared primitives app/brand chrome/`ok`/`cancel`/`loading`/`back`/`yes`/`no`, `action` for verbs/buttons, `field` for form/column/filter/entity labels, and `message` for errors/toasts/notices — **never** dump `field` keys into `common`; omit `field` until fields exist with no `.gitkeep` stubs; do not reintroduce the fixed legacy FE "everything in `common`" regression).

## Anti-patterns

- Putting a full screen in `routes/.../+page.svelte`
- PascalCase source filenames (`ProductCard.svelte`)
- Fetching with literal URLs instead of `lib/apis` + `CONSTANTS.APIS`
- Importing one feature's internals from another feature
- Defining payloads with `interface` instead of `type`
- Fetching/submitting forms inside `layouts/`
- Leaving unused demo `auth` routes behind when building a non-auth app
- Putting shared navigation shells (`sidebar`, `app-layout`) or multi-screen workspace dumps inside `features/<domain>/components/` instead of `src/layouts/` and `src/routes/`

## Feature Scaling, `as const` Constants & Dependency Rules

- **Clean blank start:** The scaffold starts without dummy `feature-a` or `overview` routes. Place each domain under `src/features/<feature>/` (with sub-folders `components/`, `composables/`, `constants/`, `types/`, `utils/` only when needed) and wire thin route entrypoints in `src/routes/`.
- **Constants-First (`as const`) Rule:** Define fixed option lists, statuses, and enums as `as const` arrays or objects in `src/lib/constants/` or `src/features/<feature>/constants/`, and derive `type` aliases from them (`export type Priority = (typeof PRIORITIES)[number]`) instead of duplicating raw string unions.
- **Clean Naming & Scaling (~200–250 lines):** Use specific `kebab-case` filenames; ban vague `-helpers.ts` or `misc/` catch-alls. Split files exceeding ~200–250 lines or holding distinct responsibilities into focused sub-modules.
- **Dependency Direction:** Keep `src/lib/` and `src/lib/utils/` free of feature or UI imports, keep `src/layouts/` free of business logic, and keep features decoupled from unrelated features.
