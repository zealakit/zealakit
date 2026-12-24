---
name: project-structure
description: >-
  Defines Next.js App Router folder layout, [locale] routing, server/client
  component export rules, shared chrome, the client kernel (layouts, lib,
  hooks, configs), handlers, and naming for this next template. Use when
  adding pages, placing components, choosing server.tsx vs client.tsx,
  wiring APIs or i18n, or answering “where does this belong?”.
---

# Project structure

Opinionated App Router layout for a multilingual Next.js app. Page widgets live in route groups. `src/components/` holds design-system primitives (`ui`) and app-wide shared widgets.

**Naming hard rule:** all source **file and folder** names use **kebab-case** (including `.tsx`). React component **identifiers** use **PascalCase**. Never `HeroBanner.tsx` — use `hero-banner/` exporting `HeroBanner`.

Path alias: `@/*` → `src/*`.

## Inspect first & business-first boundary

Before creating files, inspect `package.json`, `next.config.*`, `tsconfig.json`, and `src/proxy.ts` to verify the installed Next.js / React / i18n versions and conventions. Keep business rules and persistence access in `src/lib/` (and view models in `src/app/_views/<surface>/<page>/_handlers/`), leaving pages, layouts, Route Handlers, and server mutations thin.

## When to apply

- “Where should I put X?”
- New page / route group / shared widget / API module
- Choosing SSR vs CSR export files
- Naming CSS modules and component folders
- App chrome, feature shells, constants, shared hooks, bootstrap config

Do **not** use this skill to choose a UI kit. Recipes may add libraries into the same folders.

This app is already structured. Do **not** reshape into `src/pages/` or a Pages Router tree.

---

## Root

```
project/
├── public/
├── src/
├── next.config.ts
├── package.json
└── <tooling configs>
```

---

## `src/` tree

```
src/
├── proxy.ts                      # next-intl proxy; matcher must exclude `/api`
├── app/
│   ├── layout.tsx                # Root shell: fonts, globals.css, <html>/<body>
│   ├── globals.css
│   ├── api/                      # Route Handlers (no locale prefix)
│   │   └── health/route.ts       # GET /api/health
│   ├── _views/                   # Screen, feature & shared views (keeps app/[locale]/ shallow)
│   │   ├── shared/               # Views/widgets reused across multiple routes / groups
│   │   ├── site/                 # Public marketing views (`home/`, `about-us/`, …)
│   │   ├── entry/                # Optional — unauthenticated entry views
│   │   └── console/              # Optional — authenticated product views
│   └── [locale]/                 # Strictly route segments, route groups, layout.tsx, page.tsx
│       ├── layout.tsx            # Validate locale + NextIntlClientProvider
│       ├── (site)/               # Public marketing / site route group
│       │   ├── layout.tsx        # Site chrome (header, nav)
│       │   ├── page.tsx          # Thin route delegating to @/app/_views/site/home
│       │   └── about-us/page.tsx
│       ├── (entry)/              # Optional — unauthenticated entry flows
│       ├── (console)/            # Optional — authenticated app / dashboard
│       └── (landing)/            # Optional — campaign / one-off landing pages
├── layouts/                      # App chrome shells (from client-shared-pieces recipe)
│   ├── console-layout/           # Authenticated app frame (sidebar, header, footer, …)
│   └── entry-layout/             # Unauthenticated entry (login, sign-up, forgot password, …)
├── components/                   # App-wide shared UI & UI primitives (`ui/`)
├── lib/                          # Non-UI kernel (from client-shared-pieces recipe)
│   ├── apis/                     # Remote API functions + models
│   ├── constants/                # Routes, endpoints, storage keys
│   └── utils/                    # Pure helpers
├── hooks/                        # Rare shared hooks only (from client-shared-pieces recipe)
├── configs/                      # App bootstrap (theme, env flags)
└── i18n/
    ├── request.ts
    ├── routing.ts
    ├── navigation.ts
    ├── messages.ts
    ├── get-translation.ts        # Server helper
    ├── use-translations.ts       # Client helper
    └── locales/<lang>/*.json
```

Folders added by recipes (same **role**, library may vary):

| Folder | Role | Example libraries |
| --- | --- | --- |
| `src/components/ui/` | Design-system primitive wrappers | Ant Design, MUI, shadcn/ui, … |

---

## Route groups vs `_views/` & `_views/shared/`

| Location | Role |
| --- | --- |
| `app/[locale]/(<group>)/` | Strictly route segments, route groups, `layout.tsx`, and `page.tsx` delegating to `_views/` |
| `app/_views/<surface>/<page>/` | Page view entry (`index.tsx`), page widgets, and per-page `_handlers/` |
| `app/_views/shared/<name>/` | Shared views/widgets reused across **multiple routes and/or groups**; often needs both SSR and CSR exports |
| `app/[locale]/layout.tsx` | Locale boundary + i18n provider only |
| `app/layout.tsx` | Global Next shell (`html` / `body` / fonts / CSS) |

Route group folders `(…)` do **not** appear in the URL. Keep `app/[locale]/` strictly for routing and layout boundaries; place page views, per-page `_handlers/`, and widgets under `src/app/_views/<surface>/<page>/`, and cross-route shared views under `src/app/_views/shared/`.

### `_views/` placement (hard rules)

1. **Page views & `_handlers/` in `src/app/_views/<surface>/<page>/`** — organize by surface (`site/`, `console/`, `entry/`, `landing/`) and page (`home/`, `tasks/`, `login/`). Export a view entry (`index.tsx`) and keep its widgets (`<widget>/template.tsx` + `server.tsx`/`client.tsx`) and `_handlers/` directly beneath `<page>/`.
2. **Keep `app/[locale]/` strictly for routing & layouts** — `page.tsx` should only handle route params/metadata/Suspense and render the view from `@/app/_views/...`; `layout.tsx` for `(entry)`/`(console)` should compose `src/layouts/<name>-layout/index.tsx`.
3. **`src/app/_views/shared/` (no leading `_`)** — only when the same widget is reused across **more than one** route or group. Do **not** park single-page widgets in `shared/` “just in case”, and do **not** place `_shared/` or deep `_components/` trees inside `app/[locale]/`.

```
# ✅ page view, per-page _handlers, and widgets in _views/site/home/
src/app/
├── _views/
│   ├── shared/
│   │   └── locale-switcher/
│   └── site/home/
│       ├── index.tsx
│       ├── _handlers/index.ts
│       ├── hero-banner/
│       └── solutions/
└── [locale]/(site)/
    └── page.tsx                    # renders <HomeView /> from @/app/_views/site/home

# ❌ group-level _handlers or _shared inside app/[locale]/
src/app/[locale]/_shared/locale-switcher/
src/app/_views/site/_handlers/index.ts
```

### Optional route groups

`(site)` is the default. The groups below are **optional** — keep or grow them only when the product needs that surface. Stubs in the template are starting points, not required features.

| Group | Use when | Typical routes | Layout chrome |
| --- | --- | --- | --- |
| `(site)` | Always (default) | `/`, `/about-us`, … | Public header / footer in `(site)/layout.tsx` |
| `(entry)` | Auth / onboarding before the app | `/auth/login`, `/auth/sign-up`, forgot-password, … | `(entry)/layout.tsx` renders `src/layouts/entry-layout` |
| `(console)` | Signed-in product UI | `/console`, settings, resource CRUD, … | `(console)/layout.tsx` renders `src/layouts/console-layout` |
| `(landing)` | Campaign or one-off pages that should **not** inherit `(site)` chrome | promo slugs, … | Sparse or custom layout in the group (or none) |

**Rules for optional groups**

- Create `(entry)` / `(console)` / `(landing)` only when you need a **different layout boundary** from `(site)`.
- Do not put login screens under `(site)` if they need a different chrome — use `(entry)`.
- Do not put dashboard screens under `(site)` — use `(console)`.
- Do not force campaign pages through the marketing header — use `(landing)`.
- `(entry)/layout.tsx` and `(console)/layout.tsx` are the App Router boundaries. Visual chrome (sidebar, header, logo) lives in `src/layouts/` and is rendered from those files.
- `(site)` and `(landing)` chrome stays in that group’s `layout.tsx`. Do not fold marketing or campaign shells into `src/layouts/`.
- Cross-route / cross-group widgets (e.g. locale switcher) stay in `src/app/_views/shared/`.
- Delete unused optional groups rather than leaving empty placeholders in a real app.

Example shapes (optional):

```
(entry)/
├── layout.tsx                 # Renders EntryLayout from @/layouts/entry-layout
└── auth/
    ├── login/page.tsx
    └── sign-up/page.tsx

(console)/
├── layout.tsx                 # Renders ConsoleLayout from @/layouts/console-layout
└── console/page.tsx

(landing)/
├── layout.tsx                 # Optional sparse/custom layout
└── campaign-example/
    └── page.tsx               # Delegates to @/app/_views/landing/campaign-example
```

---

## Shared folders

These sit beside `app/` and `i18n/`. Route groups own pages and their widgets. The folders below own entry/console chrome, the non-UI kernel, and bootstrap.

### `src/layouts/`

App-level chrome for `(entry)` and `(console)` — **not** page screens and **not** CRUD forms.

```
layouts/
├── console-layout/          # Logged-in frame: sidebar, header, footer, …
│   └── index.tsx
└── entry-layout/            # Public auth entry: login, sign-up, forgot password, …
    └── index.tsx
```

| Layout | Composed by | Role |
| --- | --- | --- |
| `console-layout` | `app/[locale]/(console)/layout.tsx` | Shell around authenticated console routes |
| `entry-layout` | `app/[locale]/(entry)/layout.tsx` | Shell around unauthenticated entry routes |

**Rules**

- One kebab-case folder per layout; export the layout component from `index.tsx`.
- `(entry)/layout.tsx` and `(console)/layout.tsx` are the App Router boundaries (`children`). Their visual frames live in `src/layouts/entry-layout` and `src/layouts/console-layout`.
- `(site)` and `(landing)` keep their chrome in that group’s `layout.tsx`.
- Layouts may wrap `children` and shared chrome only.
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
| `apis/models/` | Request/response types (`*.model.ts`) |
| `constants/` | `ROUTES`, `APIS`, `STORAGE` — path and endpoint strings. Locale codes stay in `src/i18n/` |
| `utils/` | Pure helpers |

Per-page `_handlers/` map API results into view models. They call `lib/apis`; they do not replace it.

### `src/hooks/`

Cross-route hooks only (e.g. `use-mobile-view.ts`). Hooks used by one widget stay next to that widget.

### `src/configs/`

Bootstrap configuration modules (theme, env-derived flags). Not a business feature and not copy.

---

## Component folder contract

Each widget folder under `_views/<surface>/<page>/` or `_views/shared/`:

```
<widget-name>/
├── template.tsx                         # Presentational view (no "use client" unless the view itself needs it)
├── server.tsx                           # Optional SSR export entry
├── client.tsx                           # Optional CSR export entry
├── skeleton.tsx                         # Loading UI
└── <page-or-scope>-<widget-name>.module.css   # Optional scoped CSS
```

### Hard rules

1. **`server.tsx` and `client.tsx` are export entries only.**
   - Pages / layouts import from `./server` or `./client`.
   - Files **inside the same folder must not import both** `server.tsx` and `client.tsx`.
2. **`template.tsx` owns the view.**
   - SSR / SEO path: `server.tsx` imports `template.tsx` and prepares data.
   - CSR / lighter server path: `client.tsx` imports `template.tsx` (and may fetch on the client).
3. **Usually create only one of `server.tsx` or `client.tsx`.**
   - SEO-critical / first-paint content → `server.tsx`
   - Deferred / interactive / secondary blocks → `client.tsx`
4. **Use `_views/shared/` when the same widget is reused in multiple places and some call sites need SSR while others need CSR.**
   - Then provide **both** `server.tsx` and `client.tsx`.
   - Still: never import both from a sibling file; call sites choose one entry.
5. **`skeleton.tsx`** is the loading fallback (often with `Suspense`).
6. **CSS module name:** `<page>-<component-name>.module.css` for page widgets (e.g. `home-hero-banner.module.css`), or `shared-<component-name>.module.css` for `_views/shared/`.
   - Skip the CSS file when styling comes from a library (MUI, Tailwind, …).
7. **No stray files or bare entrypoints:** Every widget folder under `_views/<surface>/<page>/`, `_views/shared/`, or `_components/` must pair `template.tsx` with `server.tsx` and/or `client.tsx` (never emit `client.tsx` or `server.tsx` without `template.tsx`, and never place stray `*-tab.tsx` or standalone `.tsx` files directly at the container root).
8. **Max 2 folder levels under `_components/`:** Keep `_components/` flat at `<widget>/` (`_components/<section-or-widget>/template.tsx`) or at most 2 levels when grouping tightly coupled section sub-parts (`_components/<section>/<sub-widget>/template.tsx`). Never nest 3+ folder levels deep under `_components/`.

### Examples in this template

| Widget | Mode | Why / placement |
| --- | --- | --- |
| `_views/site/home/hero-banner` | `server.tsx` only | Home page view under `src/app/_views/site/home/` |
| `_views/site/home/solutions` | `client.tsx` only | Home page deferred section under `src/app/_views/site/home/` |
| `_views/shared/locale-switcher` | both exports | Used from `(site)` layout (and reusable elsewhere) → `_views/shared` |

Import examples:

```ts
import { HomeView } from "@/app/_views/site/home";
import { LocaleSwitcher } from "@/app/_views/shared/locale-switcher/server";
// import { LocaleSwitcher } from "@/app/_views/shared/locale-switcher/client";
import { HeroBanner } from "./hero-banner/server";
import { Solutions } from "./solutions/client";
```

---

## `_handlers/`

Per-page view models for pages and server components. Remote calls stay in `lib/apis`.

```
_views/<surface>/<page>/_handlers/index.ts
```

- Map `lib/apis` results into the shape the page needs — not inside `template.tsx`.
- Do not open a second HTTP client here.
- Server components may `await` handlers directly.
- Client components may call handler functions only if they are browser-safe (no `server-only` secrets). Prefer a client handler when the mapping diverges.

---

## i18n

| File | Role |
| --- | --- |
| `i18n/routing.ts` | Locales + default locale |
| `i18n/navigation.ts` | Locale-aware `Link`, `useRouter`, … |
| `i18n/request.ts` | Load messages for the active locale |
| `i18n/get-translation.ts` | Server: `await getTranslation(["common", "action"])` |
| `i18n/use-translations.ts` | Client: `useTranslations(["common"])` |
| `i18n/locales/<lang>/*.json` | Namespaces: `common`, `action`, `field`, `message` |

Keys use `namespace:PATH.TO.KEY` (e.g. `common:SITE.NAV.HOME`). Add every new key to **all** languages.
**Namespace boundary (hard gate):** Do **NOT** dump `field` keys (form labels, placeholders, column headers, filter/attribute names, entity/stat labels) into `common` to "save files" or "keep things flat." Keep `common` strictly for shared cross-surface primitives (app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`); if a project has zero fields yet, omit `field` (create-on-demand, no empty `.gitkeep` stubs). The legacy FE "everything in `common`" regression is already fixed — do not reintroduce it.

---

## Naming conventions

| What | Case | Example |
| --- | --- | --- |
| Folders | `kebab-case` | `hero-banner/`, `console-layout/` |
| Source files | `kebab-case` | `server.tsx`, `home-hero-banner.module.css` |
| Component / type identifiers | `PascalCase` | `HeroBanner`, `ConsoleLayout`, `EntryLayout` |
| Hooks / functions | `camelCase` | `useMediaQuery`; file `use-media-query.ts` |

**Never:** `PascalCase.tsx` filenames, importing both `server` and `client` from the same sibling module, putting page-only widgets in `_views/shared/` “just in case”.

---

## TypeScript

Prefer **functional** style and **`type` aliases**, not `interface`. Use `import type` for type-only imports.

---

## Placement decision tree

1. **URL / screen?** → `app/[locale]/<group>/<route>/page.tsx`
   - Public marketing → `(site)/`
   - Auth / onboarding → `(entry)/` *(optional)*
   - Signed-in app → `(console)/` *(optional)*
   - Campaign / one-off → `(landing)/` *(optional)*
2. **Page view, widgets & handlers?** → `src/app/_views/<surface>/<page>/` (e.g. `src/app/_views/console/tasks/` with `_handlers/`)
3. **UI reused across multiple routes / groups?** → `src/app/_views/shared/<widget>/`
5. **Entry or console chrome (sidebar / auth frame)?** → `layouts/<name>-layout/`, rendered from that group’s `layout.tsx`
6. **Primitive control?** → `components/ui/` (when a UI recipe is applied)
8. **SEO / first paint?** → export via `server.tsx`
9. **Deferred / interactive?** → export via `client.tsx`
10. **Loading state?** → `skeleton.tsx` + `Suspense`
11. **First-party Route Handler (this app’s HTTP API)?** → `app/api/<name>/route.ts` (never under `[locale]/`; keep `api` excluded in `proxy.ts` matcher)
12. **Remote endpoint function (calling another service)?** → `lib/apis/`
13. **Path or endpoint string?** → `lib/constants/` (`ROUTES`, `APIS`, `STORAGE`)
14. **View model for one page?** → `src/app/_views/<surface>/<page>/_handlers/` (calls `lib/apis`)
15. **Pure helper (including `cn`)?** → `lib/utils/` (e.g. `src/lib/utils/cn.ts`, re-exported from `src/lib/utils/index.ts` and imported via `@/lib/utils`, never `components/ui/cn.ts`)
16. **Cross-route hook?** → `hooks/`
17. **Theme or env bootstrap?** → `configs/`
18. **Locale code or copy?** → `src/i18n/`

---

## New page checklist

```
[ ] Add app/[locale]/<group>/<route>/page.tsx
[ ] Register nav Link via @/i18n/navigation; href from CONSTANTS.ROUTES (no locale prefix)
[ ] Add locale keys in every language under src/i18n/locales/
[ ] Put page view, widgets & _handlers under src/app/_views/<surface>/<page>/ (or _views/shared/ for multi-route)
[ ] Choose server.tsx OR client.tsx (both only for _views/shared/ dual use)
[ ] Add skeleton.tsx when the section suspends or loads async
[ ] Name CSS <page>-<component>.module.css when using CSS modules
[ ] Keep template.tsx free of export-entry imports
[ ] (entry)/(console) only: compose the group layout from src/layouts/
[ ] Remote calls in lib/apis; per-page view models in _views/<surface>/<page>/_handlers/
```

---

## Anti-patterns

| Don’t | Do instead |
| --- | --- |
| Put Route Handlers under `app/[locale]/…` | Use `app/api/…` and keep `api` in the `proxy.ts` matcher exclusion |
| Business rules or raw ORM queries directly inside `app/api/*/route.ts` or Server Actions | Keep handlers/actions thin (validate + auth at edge) and delegate to `src/lib/` services/adapters |
| Import `./server` from `./client` (or vice versa) | Call sites import one entry; both wrap `template.tsx` |
| Put `"use client"` on `template.tsx` by default | Keep template presentational; client entry owns interactivity |
| Dump all widgets in `_views/shared/` | `_views/shared/` only for true multi-route / multi-group reuse |
| Deep `_components/` trees inside `app/[locale]/` route folders | Place page views, `_handlers/`, and widgets under `src/app/_views/<surface>/<page>/` |
| Group-level `_views/<surface>/_handlers/` or `app/[locale]/_shared/` | Scope `_handlers/` per page (`_views/<surface>/<page>/_handlers/`) and move shared views to `src/app/_views/shared/` |
| `HeroBanner.tsx` PascalCase file | `hero-banner/server.tsx` exporting `HeroBanner` |
| Stray `*-tab.tsx` or standalone `.tsx` at `_components/` root | Group sub-parts inside `_components/<section>/` or give each widget its own `<widget>/` folder |
| Bare `client.tsx` / `server.tsx` without `template.tsx`, or nesting `> 2` levels under `_components/` | Pair `template.tsx` with `server.tsx` / `client.tsx` and keep `_components/` `<= 2` folder levels deep |
| Magic `/en/...` or raw paths in JSX | `Link` / `redirect` from `@/i18n/navigation`, href from `CONSTANTS.ROUTES` |
| Fetch inside `template.tsx` or a second HTTP client in `_handlers/` | `lib/apis` for the call; `_handlers/` for the view model |
| Inline endpoint strings | `CONSTANTS.APIS` in `lib/constants` |
| Sidebar markup only inside `(console)/layout.tsx` | Compose `src/layouts/console-layout` from that layout |
| Marketing header inside `src/layouts/` | Keep `(site)` chrome in `(site)/layout.tsx` |
| API calls inside `components/ui` or a page template | `lib/apis` from `_handlers/` |
| Import the vendor UI package from a page | `@/components/ui` when a UI recipe (e.g. Zealakit Headless `@zealakit/*`, `shadcn-ui`) is applied |
| Place `cn.ts` inside `src/components/ui/` | Put `cn` in `src/lib/utils/cn.ts`, export via `src/lib/utils/index.ts`, and import from `@/lib/utils` |
| Business logic / CRUD in `layouts/` | Page handlers and screens |
| Layouts under `components/layouts/` | Top-level `src/layouts/<name>-layout/` |
| Login under `(site)` with marketing chrome | `(entry)/auth/...` composing `entry-layout` |
| Dashboard under `(site)` | `(console)/...` with app chrome |
| Campaign page forced through site header | `(landing)/...` with sparse/custom layout |
| Keep empty optional groups forever | Delete unused `(entry)` / `(console)` / `(landing)` stubs |
| `html`/`body` in `[locale]/layout.tsx` when root layout exists | Root `app/layout.tsx` owns the document shell |
| `NextIntlClientProvider` in root layout | Keep provider in `app/[locale]/layout.tsx` |

---

## Feature Scaling, `as const` Constants & Dependency Rules

- **Clean blank start & cleanup:** Remove or replace unused demo segments (`about-us`) when building real app features instead of leaving unused example routes behind.
- **Constants-First (`as const`) Rule:** Define fixed option lists, statuses, and enums as `as const` arrays or objects in `src/lib/constants/` (or feature-local `constants/`), and derive `type` aliases from them (`export type Priority = (typeof PRIORITIES)[number]`) instead of duplicating raw string unions.
- **Clean Naming & Scaling (~200–250 lines):** Use specific `kebab-case` filenames; ban vague `-helpers.ts` or `misc/` catch-alls. Split files exceeding ~200–250 lines into focused sub-modules.
- **Keep layouts, routes & features separated:** Shared navigation shells (`sidebar`, `header`, `app-layout`) belong in `src/layouts/`, routes live in `src/app/`, `src/lib/` stays free of feature/UI coupling, and domain UI stays scoped rather than dumping multi-screen workspaces into a single flat `components/` folder.

---

## Related

- UI generation / refactor / performance → [.agents/skills/reactjs/SKILL.md](../reactjs/SKILL.md)
- Forms → a form recipe may add a skill under `.agents/skills/`
