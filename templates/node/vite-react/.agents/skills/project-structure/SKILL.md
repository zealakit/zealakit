---
name: project-structure
description: >-
  Defines folder layout, file naming, routing, and form placement for this SPA.
  Use when adding features, placing files, naming routes/hooks/components, wiring
  APIs, building forms/schemas, or answering “where does this belong?”. Does not
  prescribe a UI kit, HTTP client, or state library — those come from recipes.
---

# Project structure

## Non-Negotiable Checklist

- **Single feature root:** `src/app/features/<feature>/` only (`list.tsx`, `components/`, `hooks/`, `types/` — never sibling `src/features/` or feature-local `api.ts`/`*.api.ts`).
- **API layer & models:** `src/lib/apis/` only (`src/lib/apis/<resource>.ts` exported via `src/lib/apis/index.ts`, endpoints in `src/lib/constants/apis/`, models in `src/lib/apis/models/<name>.model.ts` — never `src/api/` or bare `task.ts`).
- **Types:** `src/app/features/<feature>/types/`, `src/lib/apis/models/`, or `src/general.d.ts` (never `src/types/`).
- **Chrome, shell & routes:** `src/layouts/<name>-layout/index.tsx` (`.tsx`, never `index.ts`; put shared `sidebar`, `header`, `nav`, and `footer` chrome here, free of business logic/CRUD/APIs) + `src/app/router/` + thin `src/app/index.tsx` (`<Outlet />`/provider only); define all routes with `as const` in `src/lib/constants/routes/<area>.ts` (`CONSTANTS.ROUTES...`, never raw route strings).
- **TypeScript & naming:** `kebab-case` file/folder names (React component identifiers `PascalCase`, e.g., `product-card.tsx` exporting `ProductCard`); `type` over `interface` (except ambient `.d.ts` merging); `as const` constants-first.
- **Env & URLs:** active defaults in `.env` (`VITE_PUBLIC_API_URL=http://localhost:3000`), key-only `.env.example` (`KEY=`), read via `import.meta.env.VITE_*` (`src/vite-env.d.ts`) — never hardcode `http://localhost:...` or ports in `src/`.
- **Localization / i18n:** inspect `src/lib/constants/locales/` and `src/assets/locales/<lang>/` first; render all UI copy (headings, filters, priority labels, actions, empty/error states) in `src/layouts/`, `src/app/features/`, and `src/stores/` via `useTranslation()` (`t("namespace:KEY")`) with matching keys across every supported locale — never hardcode raw UI strings in JSX or state.
- **Self-check before finishing:** audit `src/` for forbidden folders (`api`, `types`, sibling `features`), `interface`, and raw routes, run `zealakit check` + static checks/build/tests, and hand off the run command to the user.

Opinionated layout for a multi-feature SPA. Prefer **feature modules** over dumping everything into `components/`.

Path alias: `@/*` → `src/*`.

## When to apply

- “Where should I put X?”
- New feature / route / shared UI / API module
- Naming folders and files
- Creating form schemas, feature form hooks, or validation messages

Do **not** use this skill to choose a UI kit, HTTP client, or global state library. Only place, name, and wire artifacts. Recipes may add different libraries into the same folders.

This app is already structured. Do **not** reshape into `src/pages/` or a CRA-style tree.

---

## Root

```
project/
├── public/                 # Static files copied as-is
├── src/                    # All application source
├── index.html              # HTML shell
├── package.json
└── <tooling configs>       # Build, TS, lint — not app domain
```

---

## `src/` tree

```
src/
├── main.tsx                 # Bootstrap: mount app, load global CSS + config modules
├── general.d.ts             # Ambient / shared types
├── app/
│   ├── index.tsx            # Thin app shell: loading fallback + router provider
│   ├── router/              # Route tree composition (lazy segments)
│   └── features/            # One folder per business feature
├── layouts/                 # App chrome shells (from client-shared-pieces recipe)
│   ├── console-layout/      # Authenticated app frame (sidebar, header, footer, …)
│   └── entry-layout/        # Unauthenticated entry (login, sign-up, forgot password, …)
├── components/              # App-wide shared UI & UI primitives (`ui/`)
├── lib/                     # Non-UI kernel (from client-shared-pieces recipe)
│   ├── apis/                # Remote API functions + models
│   ├── constants/           # Routes, endpoints, locale codes, storage keys
│   └── utils/               # Pure helpers
├── hooks/                   # Rare shared hooks only (from client-shared-pieces recipe)
├── configs/                 # App bootstrap (i18n from client-shared-pieces vite-react overlay)
├── assets/
│   └── locales/<lang>/      # Copy namespaces (same filenames per language)
└── styles/                  # Global styles / tokens
```

Folders added by recipes (same **role**, library may vary):

| Folder | Role | Example libraries |
| --- | --- | --- |
| `src/hooks/`, `src/layouts/`, `src/lib/` | Shared client kernel (default recipe `shared/`) | — |
| `src/configs/i18n.ts` | Client bootstrap (default recipe `overlays/vite-react`) | — |
| `src/stores/` | Client / session UI state (not server cache) | Zustand, Nanostores, … |
| `src/lib/schemas/` | Validation schemas for forms / payloads | Zod, Valibot, … |
| `src/lib/fetcher/` | Shared HTTP client instance + interceptors | Ky, Axios, … |
| `src/components/ui/` | Design-system primitive wrappers | Ant Design, MUI, shadcn/ui, … |

Optional later (create when needed; do not invent a dump drawer): `queries/`.

### Forbidden / Misplaced Directory Rule (Non-Negotiable)

- **`src/app/features/<feature>/` is the ONLY valid location for feature modules.**
- **NEVER create a duplicate `src/features/` directory sibling to `src/app/`**, and **NEVER** invent ad-hoc top-level folders under `src/` (such as `src/pages/`, `src/api/`, `src/types/`, `src/utils/`) outside the `src/` tree above.
- If any misplaced `src/features/` folder exists, move its feature files into `src/app/features/<feature>/`, update route imports in `src/app/router/`, and delete `src/features/` before finishing.

---

## Folder roles

### `src/app/index.tsx` + `src/main.tsx`

| File | Role |
| --- | --- |
| `main.tsx` | Mount the root element, import global CSS and config modules (e.g. i18n), render the app. Keep side effects ordered and minimal. |
| `app/index.tsx` | Loading fallback + router provider. No screens inline. |

### `src/app/router/`

Assemble the route tree. Stay thin — **no feature UI here**.

| Unit | Role |
| --- | --- |
| `index.tsx` | Create the router, compose area arrays |
| `<feature>.tsx` | Split route tables by feature area |

**Rules**

- Lazy-load feature screen modules.
- Register the screen as a route component field (e.g. React Router `Component`, not a JSX `element`) so `.ts`/`.tsx` both work.
- Paths come from `CONSTANTS.ROUTES` (defined with `as const` in `src/lib/constants/routes/<area>.ts` and re-exported from `src/lib/constants/routes/index.ts`) — never write raw route strings in router configs, `navigate(...)`, or `<Link to=...>` links.

### `src/app/features/<feature>/`

Own one business domain.

```
src/app/features/<feature>/
├── list.tsx                  # List screen
├── detail.tsx                # Detail screen
├── components/               # UI only this feature uses
│   └── <widget-name>/
│       └── index.tsx
├── hooks/
│   └── use-<kebab>.ts
└── types/                    # Feature-only types (optional)
```

Auth-style features use one file per screen: `login.tsx`, `sign-up.tsx`, `forgot-password.tsx`.

Feature modules contain only screens, `components/`, `hooks/`, `constants/`, and `types/` — never raw API client modules (`api.ts`, `apis.ts`, `*.api.ts`).

| Unit | Role |
| --- | --- |
| `list.tsx` / `detail.tsx` | One screen = one file at the feature root |
| `components/` | Feature-private UI; do not import from another feature’s `components/` |
| `hooks/` | Feature logic |

**Rule:** Feature A must not deep-import Feature B internals. Share via `components/`, `lib/`, or `stores/`.

Default-export the screen component; router files lazy-import that module.

### `src/layouts/`

App-level chrome used by the router — **not** feature screens and **not** CRUD forms.

```
layouts/
├── console-layout/          # Logged-in frame: sidebar, header, footer, …
│   └── index.tsx
└── entry-layout/            # Public auth entry: login, sign-up, forgot password, …
    └── index.tsx
```

| Layout | Role |
| --- | --- |
| `console-layout` | Shell around authenticated console routes |
| `entry-layout` | Shell around unauthenticated entry routes |

**Rules**

- One kebab-case folder per layout; export the layout component from `index.tsx`.
- Layouts may wrap an `<Outlet />` (or children) and shared chrome only.
- No API calls, no form submit logic, no feature-specific copy beyond chrome labels.

### `src/components/ui/` (when a UI recipe is applied)

Design-system primitive wrappers (no API calls, no feature copy). One kebab-case file per primitive (`button.tsx`, …); re-export from `index.ts`. Import via `@/components/ui`, not the vendor package.

### `src/lib/`

Non-UI kernel. Import from concrete modules:

```ts
import { CONSTANTS } from "@/lib/constants";
import { apis } from "@/lib/apis";
```

| Subfolder | Role |
| --- | --- |
| `apis/` | Backend calls; one module per resource |
| `apis/index.ts` | Barrel of resource modules (`apis.example`, `apis.locale`, …) |
| `apis/models/` | Request/response types (`*.model.ts`). Shared envelope types live in `general.d.ts` |
| `constants/` | `ROUTES`, `APIS`, `LOCALES`, `STORAGE` — **no magic strings in UI** |
| `schemas/` | Validation schema factories (form recipe) |
| `utils/` | Pure helpers |
| `fetcher/` | Shared HTTP instance (HTTP-client recipe) |

### `src/stores/`

Client/session UI state only (not server cache). One concern per file: `auth.store.ts`. Present when a state recipe is applied.

### `src/hooks/`

Cross-feature hooks only (e.g. `use-mobile-view.ts`). Feature hooks stay in `features/<feature>/hooks/`.

### `src/configs/`

Bootstrap configuration modules (e.g. i18n init, env-derived flags). Not a business feature.

### `src/assets/locales/<lang>/`

Same filenames in **every** language folder:

| File | Role |
| --- | --- |
| `common.json` | Shared cross-surface primitives (app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`) |
| `action.json` | Buttons / verbs |
| `field.json` | Form labels / placeholders |
| `message.json` | Success / error / confirm / info |

Add a new key to **every** language. Reference as `namespace:KEY.PATH` (e.g. `field:NAME.LABEL`, `message:ERROR.REQUIRED`). Prefer an existing namespace over a fifth file.
**Namespace boundary (hard gate):** Do **NOT** dump `field` keys (form labels, placeholders, column headers, filter/attribute names, entity/stat labels) into `common` to "save files" or "keep things flat." Keep `common` strictly for shared cross-surface primitives (app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`); if a project has zero fields yet, omit `field` (create-on-demand, no empty `.gitkeep` stubs). The legacy FE "everything in `common`" regression is already fixed — do not reintroduce it.

### `src/styles/`

Global stylesheets and token files. Component-scoped styles live next to the component when needed.

---

## Naming conventions

| What | Case | Example |
| --- | --- | --- |
| Folders | `kebab-case` | `orders/`, `console-layout/` |
| Source files | `kebab-case` | `use-sth-in-feature.ts` |
| Component / type identifiers | `PascalCase` | `OrderList`, `ConsoleLayout`, `ExampleModel` |
| Hooks / functions | `camelCase` | `useSthInFeature`; file `use-sth-in-feature.ts` |

**Exceptions:** dotfiles / tooling (`package.json`, lint configs, `tsconfig.json`, bundler config), `index.html`, `main.tsx`, locale `*.json` names.

| Artifact | Pattern | Example |
| --- | --- | --- |
| Feature screens | `<intent>.tsx` at feature root | `list.tsx`, `detail.tsx`, `login.tsx` |
| Router area | `app/router/<area>.tsx` | `orders.tsx`, `auth.tsx` |
| Component folder | `kebab-case/` + `index.tsx` | `some-comp/index.tsx` |
| App layout | `layouts/<name>-layout/` + `index.tsx` | `layouts/entry-layout/index.tsx` |
| API module | `kebab-case.ts` | `example.ts` |
| Models | `<name>.model.ts` | `example.model.ts` |
| Schemas | `<name>.schema.ts` | `example.schema.ts` |
| Stores | `<name>.store.ts` | `auth.store.ts` |
| Constants | grouped folders | `constants/routes/orders.ts` |

**Never:** `ProductCard.tsx`, `LoginPage.tsx`, `src/pages/`, `src/api/`, `src/utils/` as a primary root, `src/types/` as a junk drawer.

---

## TypeScript

Prefer **functional** style and **`type` aliases**, not `interface`.

```ts
type ExampleFormValues = {
  name: string;
  email: string;
};
```

Use `interface` only for declaration merging (ambient `.d.ts`). Prefer `import type` for type-only imports. Colocate feature types under `features/<feature>/types/` or next to the module; shared API shapes live in `lib/apis/models/`.

---

## Placement decision tree

1. **Tied to one URL / screen?** → `app/features/<feature>/<intent>.tsx`
2. **UI only that feature uses?** → `features/<feature>/components/`
3. **App chrome around many routes (sidebar / auth frame)?** → `layouts/<name>-layout/`
4. **Reusable composite?** → `components/<shared-widget>/`
5. **Primitive control?** → `components/ui/` (when present)
6. **API / path constant / schema / pure helper?** → `lib/`
7. **Session or UI global state?** → `stores/`
8. **Copy / static JSON?** → `assets/locales/`

---

## New feature checklist

```
[ ] Create src/app/features/<feature>/
[ ] Add list.tsx (and detail/create/update as needed)
[ ] Register lazy routes in app/router/<feature>.tsx using CONSTANTS.ROUTES
[ ] Compose the area into app/router/index.tsx
[ ] Add lib/constants/routes + lib/constants/apis as needed
[ ] Add lib/apis/<resource>.ts + models
[ ] Feature hooks under features/<feature>/hooks/
[ ] Feature components under features/<feature>/components/
[ ] Locale keys in every language under assets/locales/
[ ] No cross-feature component imports
[ ] kebab-case files; PascalCase component exports
```

Form validation: a form recipe may add a skill under `.agents/skills/`.

---

## Anti-patterns

| Don’t | Do instead |
| --- | --- |
| `src/pages/` + `LoginPage.tsx` | `src/app/features/auth/login.tsx` |
| `src/features/` (sibling to `src/app/`) | `src/app/features/<feature>/` (single feature location) |
| `src/api/` / `src/utils/` as roots | `src/lib/apis/` / `src/lib/utils/` |
| Inline routes in a fat app entry | `app/router/` + thin `app/index.tsx` |
| Magic URL/API strings in JSX | `CONSTANTS.ROUTES` / `CONSTANTS.APIS` |
| Import another feature’s `components/` | Promote to `components/` or `lib/` |
| `PascalCase.tsx` filenames | `kebab-case.tsx` + PascalCase export |
| `interface` for props/models by default | `type` |
| Hardcoded validation strings in schemas | Schema factory with `t` (form recipe skill, when present) |
| API calls inside `components/ui` | `lib/apis` + feature/route |
| Business logic / CRUD in `layouts/` | Feature hooks / screens |
| Layouts under `components/layouts/` | Top-level `src/layouts/<name>-layout/` |
| Bind a folder to one library forever | Same folder, recipe picks the library |

---

## Feature Scaling, `as const` Constants & Dependency Rules

- **Clean blank start & single feature root:** The scaffold starts without dummy `feature-a`, `feature-b`, or `overview` modules. Create each real domain **only** under `src/app/features/<feature>/` (never `src/features/`, with sub-folders `components/`, `hooks/`, `constants/`, `types/`, `utils/` added only when needed) and wire its routes in `src/app/router/`.
- **Constants-First (`as const`) Rule:** Define fixed option lists, statuses, and enums as `as const` arrays or objects in `src/lib/constants/` (app-wide) or `src/app/features/<feature>/constants/` (feature-specific), and derive `type` aliases from them (`export type Priority = (typeof PRIORITIES)[number]`) instead of duplicating raw string unions.
- **Clean Naming & Scaling (~200–250 lines):** Use specific `kebab-case` filenames (`order-status.ts`, `task-filters.ts`). Ban vague `-helpers.ts` or `misc/` catch-alls. When a file exceeds ~200–250 lines or accumulates distinct responsibilities, split it into focused sub-modules.
- **Dependency Direction:** Keep `src/lib/` and `src/lib/utils/` free of feature or UI imports, keep `src/layouts/` free of business logic, and keep features decoupled from unrelated features (import shared primitives from `@/components/ui` and utilities from `@/lib/utils`).
- **No monolithic feature dumps:** Never dump an entire multi-screen app (`sidebar`, `list-view`, `kanban-view`, `calendar-view`, `trash-view`, `workspace`) inside a single flat `features/<domain>/components/` folder. Keep shared chrome in `src/layouts/<name>-layout/` and register real routes in `src/app/router/`.

---

## Related

- UI generation / refactor / performance → [.agents/skills/reactjs/SKILL.md](../reactjs/SKILL.md)
- Forms → a form recipe may add a skill under `.agents/skills/`
