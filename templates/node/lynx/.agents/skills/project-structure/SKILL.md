---
name: project-structure
description: >-
  Defines folder layout, file naming, navigation, dual-thread boundaries,
  API/model wiring, CSS tokens, i18n, and module placement for this Lynx +
  Rspeedy app. Use when adding features, placing views/hooks/components, wiring
  APIs, building forms, or answering "where does this belong?". Does not
  prescribe a state or HTTP library — those come from recipes.
---

# Project Structure (Lynx + Rspeedy)

## Non-Negotiable Checklist

- **Single feature root:** `src/app/features/<feature>/` only (`index.tsx` / `list.tsx` / `detail.tsx`, `*.css`, `components/`, `hooks/`, `types/` — never sibling `src/features/`, `src/screens/`, `src/pages/`, or feature-local `api.ts`/`*.api.ts`).
- **API layer & models:** `src/lib/apis/` only (`src/lib/apis/<resource>.ts` exported via `src/lib/apis/index.ts`, endpoints in `src/lib/constants/apis/`, models in `src/lib/apis/models/<name>.model.ts` — never `src/api/` or bare `task.ts`). Mark network/data helpers with `"background only"`.
- **Types:** `src/app/features/<feature>/types/`, `src/lib/apis/models/`, or `src/general.d.ts` (never `src/types/`).
- **Navigation & shell:** Lightweight typed screen stack in `src/app/navigation/` + thin `src/app/index.tsx` (`LocaleProvider` + `QueryProvider` if installed + `AppNavigator` only; no inline feature screens); define all screen keys with `as const` in `src/lib/constants/routes/` (`CONSTANTS.ROUTES...`, never raw route strings or `react-router-dom`). Do **not** create web `src/layouts/` sidebar chrome or `index.html`.
- **Lynx primitives & CSS:** Render `<view>`, `<text>`, `<scroll-view>`, `<image>`, `<input>`, `<list>` with Lynx-compatible CSS tokens in `src/styles/` and colocated component `.css` files — never HTML DOM tags (`<div>`, `<span>`, `<button>`) or web Tailwind/Grid utilities.
- **Dual-thread discipline:** Keep main-thread gesture/animation handlers (`main-thread:bindtap`) annotated with `"main thread"` and free of network/store I/O; keep API calls, storage adapters, and business/data orchestration on the background thread (`"background only"`).
- **TypeScript & naming:** `kebab-case` file/folder names (ReactLynx components `PascalCase`, e.g., `order-card/index.tsx` exporting `OrderCard`; never `App.tsx`, `HomeScreen.tsx`, or `LoginPage.tsx`); `type` over `interface` (except ambient `.d.ts` declaration merging like `src/rspeedy-env.d.ts`); `as const` constants-first.
- **Env & URLs:** active defaults in `.env` (`PUBLIC_API_URL=http://localhost:3000`), key-only `.env.example` (`KEY=`), typed in `src/rspeedy-env.d.ts`, read via `import.meta.env.PUBLIC_*` in `src/configs/env.ts` — never hardcode `http://localhost:...` or ports in `src/`.
- **Localization / i18n:** inspect `src/lib/constants/locales/` and `src/assets/locales/<lang>/` first; render all UI copy (titles, labels, buttons, empty/error states) via `useTranslation()` from `@/configs/i18n` (`t("namespace:KEY")`) with matching keys across every supported locale — never hardcode raw UI strings in JSX or state.
- **Self-check before finishing:** audit `src/` for forbidden folders (`features`, `screens`, `pages`, `layouts`, `api`, `types`, `utils`), HTML tags, `window`/`document`/`localStorage`, `interface`, raw route strings, and hardcoded URLs; run `zealakit check`, `pnpm check` / `pnpm typecheck`, `pnpm test`, and `pnpm build` (`rspeedy build`); hand off `pnpm dev` to the user.

Opinionated layout for a multi-feature Lynx app. Prefer **feature modules** over dumping everything into `components/`.

Path alias: `@/*` → `src/*`.

## When to apply

- "Where should I put X?"
- New feature / view / navigator / shared component / API module
- Naming folders, stylesheets, and files
- Separating main-thread UI handlers from background-thread API/state logic

Do **not** use this skill to choose a state or HTTP client library. Only place, name, and wire artifacts. Recipes may add different libraries into the same folders.

This app is already structured. Do **not** reshape into `src/screens/`, `src/pages/`, or a browser-SPA layout.

---

## Root

```text
project/
├── lynx.config.ts          # Rspeedy config (pluginReactLynx, pluginQRCode, @ alias)
├── src/                    # All application source
├── package.json            # "type": "module", rspeedy dev/build/preview, typecheck, test
└── tsconfig.json           # jsxImportSource: "@lynx-js/react", strict, @/* alias
```

---

## `src/` tree

```text
src/
├── index.tsx                # Bootstrap: root.render(<App />) + import.meta.webpackHot?.accept()
├── rspeedy-env.d.ts         # @lynx-js/rspeedy/client + @lynx-js/react + ImportMetaEnv + *.css
├── general.d.ts             # Ambient / shared types
├── app/
│   ├── index.tsx            # Thin app shell: LocaleProvider + AppNavigator
│   ├── navigation/          # Lightweight typed screen stack / router seam
│   └── features/            # One folder per business feature (screens + *.css + private UI/hooks)
├── components/              # App-wide reusable Lynx UI primitives (ScreenShell, etc.)
├── styles/                  # Global Lynx CSS custom properties (tokens.css, globals.css)
├── configs/                 # App bootstrap: env.ts (PUBLIC_*) + ReactLynx i18n.tsx
├── hooks/                   # Rare cross-feature hooks only
├── lib/                     # Non-UI kernel (background-thread safe)
│   ├── apis/                # 'background only' remote API functions + models/*.model.ts
│   ├── constants/           # routes/, apis/, locales/, storage/ (as const)
│   └── utils/               # Pure helpers (re-exported via index.ts)
└── assets/
    └── locales/<lang>/      # Copy namespaces (same filenames per language)
```

Folders added by portable recipes (same **role**, library may vary):

| Folder / File | Role | Example recipes |
| --- | --- | --- |
| `src/stores/` | Client / session UI state (not server cache) | `zustand` |
| `src/app/query-provider.tsx` | Server-state cache provider wired in `src/app/index.tsx` | `tanstack-query` |
| `src/lib/schemas/` | Validation schemas for forms / payloads | `hookform-zod` |
| `src/lib/fetcher/` | Shared HTTP client + pluggable `TokenStorage` adapter | `axios` |
| `src/lib/utils/common.ts` | Utility wrappers re-exported via `src/lib/utils/index.ts` | `lodash` |

Optional later (create only when needed; never commit empty `.gitkeep` folders): `src/queries/`.

### Forbidden / Misplaced Directory Rule (Non-Negotiable)

- **`src/app/features/<feature>/` is the ONLY valid location for feature modules.**
- **NEVER create** `src/features/`, `src/screens/`, `src/pages/`, `src/layouts/`, `src/api/`, `src/types/`, `src/utils/`, `index.html`, or standalone `ios/`/`android/` trees inside the Lynx bundle project.
- If any misplaced folder exists, move files into the canonical locations above, update imports in `src/app/navigation/`, and delete the misplaced directory before finishing.

---

## Folder roles

### `src/index.tsx` + `src/app/index.tsx`

| File | Role |
| --- | --- |
| `src/index.tsx` | Call `root.render(<App />)` and wire `import.meta.webpackHot?.accept()`. Zero UI or business logic. |
| `src/app/index.tsx` | Import `../styles/globals.css`, mount root providers (`LocaleProvider`, `QueryProvider` if installed, `AppNavigator`). No inline feature screens or API calls. |

### `src/app/navigation/`

Manage screen transitions via lightweight typed stack/route state (no `react-router-dom` or browser History API). Stay thin — **no feature business logic here**.

| Unit | Role |
| --- | --- |
| `types.ts` | `ScreenEntry` / typed route params derived from `CONSTANTS.ROUTES` |
| `index.tsx` | `AppNavigator` rendering the active feature screen and exposing typed navigation callbacks/context |

**Rules**

- Route keys come exclusively from `CONSTANTS.ROUTES` (`as const` in `src/lib/constants/routes/`) — never write raw screen strings in navigator switches or tap handlers.

### `src/app/features/<feature>/`

Own one business domain.

```text
src/app/features/<feature>/
├── index.tsx                 # Primary screen (or list.tsx / detail.tsx for multi-screen domains)
├── <feature>.css             # Lynx-compatible stylesheet for the feature screen
├── detail.tsx                # Secondary screen at feature root
├── components/               # UI only this feature uses
│   └── <widget-name>/
│       ├── index.tsx
│       └── <widget-name>.css
├── hooks/
│   └── use-<kebab>.ts
├── constants/                # Feature-only as const tables (optional)
└── types/                    # Feature-only types (optional)
```

Feature modules contain only screens, colocated `.css`, `components/`, `hooks/`, `constants/`, and `types/` — **never** raw API client modules (`api.ts`, `apis.ts`, `*.api.ts`).

| Unit | Role |
| --- | --- |
| `index.tsx` / `list.tsx` / `detail.tsx` | One screen = one file at the feature root |
| `components/` | Feature-private UI; do not import from another feature's `components/` |
| `hooks/` | Background-thread state, navigation actions, and data-hook composition |

**Rule:** Feature A must not deep-import Feature B internals. Share via `src/components/`, `src/lib/`, or `src/stores/`.

### `src/components/` & `src/styles/`

- `src/components/`: App-wide reusable Lynx UI primitives (`ScreenShell`, buttons, cards, empty states) using `<view>`, `<text>`, `<scroll-view>` + colocated `.css`. No API calls, no feature-specific copy. Re-export via `src/components/index.ts`.
- `src/styles/`: Global Lynx CSS custom properties (`tokens.css`) and base layout classes (`globals.css`). Use CSS variables (`var(--color-surface)`, `var(--space-md)`) instead of hardcoded hex values across component stylesheets.

### `src/lib/`

Non-UI kernel. Must never import from `src/app/` or `src/components/`.

```ts
import { CONSTANTS } from "@/lib/constants";
import { fetchHealthStatus } from "@/lib/apis";
import { buildApiUrl } from "@/lib/utils";
```

| Subfolder | Role |
| --- | --- |
| `apis/` | `"background only"` backend calls; one kebab-case module per resource (`orders.ts`), re-exported via `apis/index.ts` |
| `apis/models/` | Request/response types (`<resource>.model.ts`). Shared envelope types live in `src/general.d.ts` |
| `constants/` | `ROUTES`, `APIS`, `LOCALES`, `STORAGE` — **no magic strings in UI** |
| `schemas/` | Zod validation schema factories (when `hookform-zod` is installed) |
| `utils/` | Pure helpers (`*.ts` + co-located `*.test.ts`), always imported via `@/lib/utils` |
| `fetcher/` | Shared Axios client + `configureTokenStorage` / `configureApiBaseUrl` (when `axios` is installed) |

### `src/stores/`

Client/session UI state only (not server cache). One concern per file (`auth.store.ts`). Present when `zustand` is applied.

### `src/hooks/`

Cross-feature hooks only. Feature hooks stay in `src/app/features/<feature>/hooks/`.

### `src/configs/`

Bootstrap configuration modules (`env.ts`, `i18n.tsx`). `env.ts` reads `import.meta.env.PUBLIC_*` typed in `src/rspeedy-env.d.ts`. `i18n.tsx` provides zero-dependency ReactLynx `LocaleProvider` and `useTranslation()` without `react-i18next` peer/type conflicts or `localStorage`.

### `src/assets/locales/<lang>/`

Same filenames and key trees in **every** language folder:

| File | Role |
| --- | --- |
| `common.json` | Shared UI copy (app title, generic nouns, tab labels) |
| `action.json` | Buttons / verbs |
| `field.json` | Form labels / placeholders |
| `message.json` | Success / error / empty / confirm messages |

Add every new key to **all** locales (`en`, `vi`, …). Reference as `namespace:KEY` (e.g. `field:API_URL`, `action:SWITCH_LANGUAGE`).

---

## Naming conventions

| What | Case | Example |
| --- | --- | --- |
| Folders | `kebab-case` | `orders/`, `screen-shell/` |
| Source & CSS files | `kebab-case` | `use-order-list.ts`, `screen-shell.css` |
| Component / type identifiers | `PascalCase` | `OrderListScreen`, `ScreenShell`, `OrderModel` |
| Hooks / functions | `camelCase` | `useOrderList`; file `use-order-list.ts` |

**Exceptions:** dotfiles / tooling (`package.json`, `lynx.config.ts`, `tsconfig.json`), `src/index.tsx`, `src/rspeedy-env.d.ts`, locale `*.json` files.

| Artifact | Pattern | Example |
| --- | --- | --- |
| Feature screens | `<intent>.tsx` + `<intent>.css` at feature root | `index.tsx`, `home.css`, `list.tsx`, `detail.tsx` |
| Navigator | `app/navigation/index.tsx` + `types.ts` | `index.tsx`, `types.ts` |
| Component folder | `kebab-case/` + `index.tsx` + `<name>.css` | `screen-shell/index.tsx`, `screen-shell/screen-shell.css` |
| API module | `kebab-case.ts` | `orders.ts` |
| Models | `<name>.model.ts` | `order.model.ts` |
| Schemas | `<name>.schema.ts` | `order.schema.ts` |
| Stores | `<name>.store.ts` | `auth.store.ts` |
| Unit tests | `<module>.test.ts` | `api.test.ts` |

**Never:** `App.tsx`, `HomeScreen.tsx`, `LoginPage.tsx`, `src/screens/`, `src/pages/`, `src/features/`, `src/layouts/`, `src/api/`, `src/utils/` as a primary root, `src/types/` as a junk drawer.

---

## TypeScript

Prefer **functional** style and **`type` aliases**, not `interface`.

```ts
type OrderFormValues = {
  title: string;
  quantity: number;
};
```

Use `interface` only for declaration merging in ambient `.d.ts` files (`src/rspeedy-env.d.ts`). Prefer `import type` for type-only imports (`import type { ReactNode } from "@lynx-js/react"`). Files containing JSX **must** use `.tsx` (never `.ts`). Colocate feature types under `src/app/features/<feature>/types/` or next to the module; shared API shapes live in `src/lib/apis/models/`.

---

## Placement decision tree

1. **A navigable screen / view?** → `src/app/features/<feature>/<intent>.tsx` (+ `.css`)
2. **UI only that feature uses?** → `src/app/features/<feature>/components/`
3. **Screen stack switcher or route param types?** → `src/app/navigation/`
4. **Reusable Lynx UI primitive across features?** → `src/components/`
5. **Global CSS variable or base rule?** → `src/styles/tokens.css` or `src/styles/globals.css`
6. **Background API call, constant, Zod schema, or pure helper?** → `src/lib/`
7. **Session or UI global state?** → `src/stores/`
8. **Copy / translations?** → `src/assets/locales/<lang>/`

---

## New feature checklist

```text
[ ] Create src/app/features/<feature>/
[ ] Add index.tsx + <feature>.css (and list.tsx / detail.tsx as needed)
[ ] Add route constant in src/lib/constants/routes/ (as const)
[ ] Register screen in src/app/navigation/index.tsx & types.ts
[ ] Add src/lib/constants/apis/ + 'background only' src/lib/apis/<resource>.ts + models/<resource>.model.ts
[ ] Feature hooks under src/app/features/<feature>/hooks/
[ ] Feature components under src/app/features/<feature>/components/
[ ] Locale keys in every language under src/assets/locales/
[ ] Only Lynx primitives (<view>/<text>/<scroll-view>); no HTML DOM or localStorage/window
[ ] Separate 'main thread' gesture handlers from 'background only' API/data work
[ ] kebab-case files; PascalCase component exports; .tsx for JSX; type over interface
```

---

## Anti-patterns

| Don't | Do instead |
| --- | --- |
| `src/screens/` or `src/features/` | `src/app/features/<feature>/` (single feature root) |
| `src/layouts/` web sidebar chrome | `ScreenShell` in `src/components/` + navigator in `src/app/navigation/` |
| `src/api/` / `src/utils/` / `src/types/` | `src/lib/apis/` / `src/lib/utils/` / `features/<f>/types/` or `src/general.d.ts` |
| `HomeScreen.tsx` / `App.tsx` filenames | `kebab-case.tsx` (`home/index.tsx`, `app/index.tsx`) + `PascalCase` export |
| HTML `<div>`, `<span>`, `<button>`, `<p>` | Lynx `<view>`, `<text>`, `<scroll-view>`, `<image>`, `<input>`, `<list>` |
| `react-router-dom` or `window.history` | Typed screen stack in `src/app/navigation/` + `CONSTANTS.ROUTES` |
| `window`, `document`, `localStorage` | Background-thread safe storage adapter (`configureTokenStorage`) |
| Network calls inside `'main thread'` handlers | Keep network/state logic in `'background only'` `src/lib/apis/` & hooks |
| JSX inside `.ts` files | Always use `.tsx` for files returning JSX (`src/configs/i18n.tsx`, etc.) |
| Hardcoded `http://localhost:3000` in `src/` | Active `.env` + key-only `.env.example`, read via `@/configs/env` (`PUBLIC_*`) |
| Importing another feature's `components/` | Promote shared UI to `src/components/` or logic to `src/lib/` |
| `interface` for props/models by default | `type` aliases (ambient `.d.ts` merging only) |
| Feature-local `api.ts` inside `features/` | `src/lib/apis/<resource>.ts` + `models/<resource>.model.ts` |

---

## Feature Scaling, `as const` Constants & Dependency Rules

- **Clean blank start & single feature root:** No dummy `feature-a`, `feature-b`, or `overview` modules. Create each real domain **only** under `src/app/features/<feature>/` and register views in `src/app/navigation/`.
- **Constants-First (`as const`) Rule:** Define fixed statuses, tabs, route names, and enums as `as const` objects/arrays in `src/lib/constants/` or `src/app/features/<feature>/constants/`, deriving `type` aliases from them (`export type Status = (typeof STATUSES)[number]`).
- **Clean Naming & Scaling (~200–250 lines):** Use specific `kebab-case` filenames (`order-status.ts`, `task-filters.ts`). Ban vague `-helpers.ts` or `misc/` catch-alls. Split files exceeding ~200–250 lines into focused sub-modules.
- **Dependency Direction:** Keep `src/lib/` free of feature or UI imports, keep `src/components/` free of API calls, and keep features decoupled from unrelated features.
- **No monolithic feature dumps:** Never dump multi-screen flows inside a single flat `features/<domain>/components/` folder; split navigable views to feature root files and register them in `src/app/navigation/`.

---

## Related

- Lynx dual-thread runtime, primitives & Rspeedy rules → [.agents/skills/lynx/SKILL.md](../lynx/SKILL.md)
- Pragmatic module, hook & component design → [.agents/skills/solid/SKILL.md](../solid/SKILL.md)
- Forms → a form recipe (`hookform-zod`) adds its skill under `.agents/skills/`
