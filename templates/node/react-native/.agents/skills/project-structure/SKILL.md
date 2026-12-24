---
name: project-structure
description: >-
  Defines folder layout, file naming, navigation, API/model wiring, forms, i18n,
  and module placement for this Expo + React Native app. Use when adding
  features, placing screens/hooks/components, wiring APIs, building forms, or
  answering "where does this belong?". Does not prescribe a state or HTTP
  library — those come from recipes.
---

# Project Structure (React Native / Expo)

## Non-Negotiable Checklist

- **Single feature root:** `src/app/features/<feature>/` only (`index.tsx` / `list.tsx` / `detail.tsx`, `components/`, `hooks/`, `types/` — never sibling `src/features/`, `src/screens/`, `src/pages/`, or feature-local `api.ts`/`*.api.ts`).
- **API layer & models:** `src/libs/apis/` only (`src/libs/apis/<resource>.ts` exported via `src/libs/apis/index.ts`, endpoints in `src/libs/constants/apis/`, models in `src/libs/apis/models/<name>.model.ts` — never `src/api/` or bare `task.ts`).
- **Types:** `src/app/features/<feature>/types/`, `src/libs/apis/models/`, or `src/general.d.ts` (never `src/types/`).
- **Navigation & shell:** React Navigation navigators in `src/app/navigation/` + thin `src/app/index.tsx` (`SafeAreaProvider` + `NavigationContainer` + `OverlayProvider` + `RootNavigator` + `StatusBar` only; no inline feature screens); define all screen names with `as const` in `src/libs/constants/routes/` (`CONSTANTS.ROUTES...`, never raw screen strings in `navigate(...)` or `<Stack.Screen name=...>`). Do **not** create web `src/layouts/` sidebar chrome or `index.html`.
- **Theme & UI primitives:** `src/theme/tokens.ts` (`as const` colors, spacing, radius, typography) + `StyleSheet.create` outside render bodies; screen shells live in `src/layouts/` (`MainLayout` via `@/layouts`) and reusable native UI primitives live in `src/components/`.
- **TypeScript & naming:** `kebab-case` file/folder names (React components `PascalCase`, e.g., `order-card.tsx` exporting `OrderCard`; never `App.tsx`, `HomeScreen.tsx`, or `LoginPage.tsx`); `type` over `interface` (except ambient `.d.ts` merging); `as const` constants-first.
- **Env & URLs:** active defaults in `.env` (`EXPO_PUBLIC_API_URL=http://localhost:3000`), key-only `.env.example` (`KEY=`), read via static dot-access `process.env.EXPO_PUBLIC_*` in `src/configs/env.ts` — never dynamic `process.env[key]` and never hardcode `http://localhost:...` or ports in `src/`.
- **Localization / i18n:** inspect `src/libs/constants/locales/` and `src/assets/locales/<lang>/` first; render all UI copy (titles, labels, buttons, empty/error states) via `useTranslation()` (`t("namespace:KEY")`) with matching keys across every supported locale — never hardcode raw UI strings in JSX or state.
- **No browser DOM or committed native trees (Expo CNG):** never import `react-dom`, `react-router-dom`, or access `window`/`document`/`localStorage`; do not commit `ios/` or `android/` under Expo CNG (if Bare RN / prebuilt native trees are tracked, treat them as user-owned and never edit without explicit scope).
- **Self-check before finishing:** audit `src/` for forbidden folders (`features`, `screens`, `pages`, `api`, `lib`, `types`), `interface`, raw screen strings, and hardcoded URLs; run `zealakit check`, `pnpm check` / `pnpm typecheck`, `pnpm test`, and `pnpm build`; hand off `pnpm dev` to the user.

Opinionated layout for a multi-feature React Native app. Prefer **feature modules** over dumping everything into `components/`.

Path alias: `@/*` → `src/*`.

## When to apply

- "Where should I put X?"
- New feature / screen / navigator / shared component / API module
- Naming folders and files
- Creating form schemas, feature hooks, or validation copy

Do **not** use this skill to choose a state or HTTP client library. Only place, name, and wire artifacts. Recipes may add different libraries into the same folders.

This app is already structured. Do **not** reshape into `src/screens/`, `src/pages/`, or an unrequested Expo Router `app/` tree.

---

## Root

```text
project/
├── index.ts                # Expo registerRootComponent(App) -> ./src/app
├── app.json                # Expo CNG config (permissions, scheme, plugins)
├── babel.config.js         # CommonJS Babel config (babel-preset-expo)
├── metro.config.js         # CommonJS Metro config (expo/metro-config)
├── .npmrc                  # node-linker=hoisted for pnpm + Metro stability
├── scripts/
│   └── check-config.mjs    # Offline CI config/entry verifier
├── src/                    # All application source
├── package.json            # No "type": "module" (keeps CJS Babel/Metro clean)
└── tsconfig.json           # Self-contained strict TS config + @/* alias
```

---

## `src/` tree

```text
src/
├── general.d.ts             # Ambient / shared types
├── app/
│   ├── index.tsx            # Thin app shell: SafeAreaProvider + NavigationContainer + OverlayProvider + RootNavigator
│   ├── navigation/          # React Navigation stack/tab/drawer navigators + param list types
│   └── features/            # One folder per business feature (screens + private UI/hooks)
├── components/              # App-wide reusable native UI primitives
├── layouts/                 # Screen layout shells (MainLayout)
├── theme/                   # Design tokens (colors, spacing, radius, typography as const)
├── configs/                 # App bootstrap: env.ts (EXPO_PUBLIC_*) + i18n.ts
├── hooks/                   # Rare cross-feature hooks only
├── libs/                    # Non-UI kernel & external library wrappers
│   ├── apis/                # Remote API functions + models/*.model.ts
│   └── constants/           # routes/, apis/, locales/, storage/ (as const)
├── utils/                   # Pure helpers (re-exported via src/utils/index.ts)
└── assets/
    └── locales/<lang>/      # Copy namespaces (same filenames per language)
```

Folders added by portable recipes (same **role**, library may vary):

| Folder / File | Role | Example recipes |
| --- | --- | --- |
| `src/stores/` | Client / session UI state (not server cache) | `zustand` |
| `src/app/query-provider.tsx` | Server-state cache provider wired in `src/app/index.tsx` | `tanstack-query` |
| `src/libs/schemas/` | Validation schemas for forms / payloads | `hookform-zod` |
| `src/libs/fetcher/` | Shared Axios HTTP client + pluggable `TokenStorage` adapter | `axios` |
| `src/libs/http-client.ts` | Shared Ky HTTP client + pluggable `TokenStorage` adapter (never import `ky` directly in features) | `kyjs` (`ky`) |
| `src/utils/common.ts` | Utility wrappers re-exported via `src/utils/index.ts` | `lodash` |

Optional later (create only when needed; never commit empty `.gitkeep` folders): `src/queries/`.

### Forbidden / Misplaced Directory Rule (Non-Negotiable)

- **`src/app/features/<feature>/` is the ONLY valid location for feature modules.**
- **NEVER create** `src/features/`, `src/screens/`, `src/pages/`, `src/api/`, `src/types/`, or `src/lib/` (use `src/libs/` and `src/utils/`) at the top level of `src/`.
- If any misplaced folder exists, move files into the canonical locations above, update imports in `src/app/navigation/`, and delete the misplaced directory before finishing.

---

## Folder roles

### `index.ts` + `src/app/index.tsx`

| File | Role |
| --- | --- |
| `index.ts` | Register the root Expo component (`registerRootComponent(App)`). Zero UI or business logic. |
| `src/app/index.tsx` | Import `@/configs/i18n`, mount root providers (`SafeAreaProvider`, `NavigationContainer`, `OverlayProvider`, `QueryProvider` if installed, `RootNavigator`, `StatusBar`). No inline feature screens or API calls. |

### `src/app/navigation/`

Compose React Navigation stacks, tabs, or drawers. Stay thin — **no feature business logic here**.

| Unit | Role |
| --- | --- |
| `types.ts` | Typed param lists (`RootStackParamList`, `<Area>StackParamList`) keyed by `CONSTANTS.ROUTES` |
| `index.tsx` | Root navigator composing feature screens or nested navigators |
| `<area>-navigator.tsx` | Optional split navigator per large area (e.g. `auth-navigator.tsx`, `main-tabs.tsx`) |

**Rules**

- Screen names come exclusively from `CONSTANTS.ROUTES` (`as const` in `src/libs/constants/routes/`) — never write raw screen strings in `<Stack.Screen name="...">` or `navigation.navigate("...")`.
- Type every screen's route params in `types.ts` so `useNavigation()` and `useRoute()` stay strictly typed.

### `src/app/features/<feature>/`

Own one business domain.

```text
src/app/features/<feature>/
├── index.tsx                 # Primary screen (or list.tsx / detail.tsx for multi-screen domains)
├── detail.tsx                # Secondary screen at feature root
├── components/               # UI only this feature uses
│   └── <widget-name>/
│       └── index.tsx
├── hooks/
│   └── use-<kebab>.ts
├── constants/                # Feature-only as const tables (optional)
└── types/                    # Feature-only types (optional)
```

Auth-style features use one file per screen: `login.tsx`, `sign-up.tsx`, `forgot-password.tsx`.

Feature modules contain only screens, `components/`, `hooks/`, `constants/`, and `types/` — **never** raw API client modules (`api.ts`, `apis.ts`, `*.api.ts`).

| Unit | Role |
| --- | --- |
| `index.tsx` / `list.tsx` / `detail.tsx` | One screen = one file at the feature root |
| `components/` | Feature-private UI; do not import from another feature's `components/` |
| `hooks/` | Feature state, navigation actions, and data-hook composition |

**Rule:** Feature A must not deep-import Feature B internals. Share via `src/components/`, `src/libs/`, `src/utils/`, or `src/stores/`.

### `src/layouts/`, `src/components/` & `src/theme/`

- `src/layouts/`: Screen layout shells wrapping `SafeAreaView` (`MainLayout` in `main-layout.tsx`, re-exported via `src/layouts/index.ts`).
- `src/components/`: App-wide reusable native UI primitives (themed buttons, empty states, form inputs). No API calls, no feature-specific copy. Re-export via `src/components/index.ts`.
- `src/theme/`: Design tokens (`colors`, `spacing`, `radius`, `typography` as `as const`) in `tokens.ts`, re-exported via `src/theme/index.ts`. Define `StyleSheet.create(...)` at module scope using `@/theme` tokens rather than inline magic hex colors or spacing numbers.

### `src/libs/` & `src/utils/`

Non-UI kernel. Must never import from `src/app/` or `src/components/`.

```ts
import { CONSTANTS } from "@/libs/constants";
import { fetchHealthStatus } from "@/libs/apis";
import { buildApiUrl } from "@/utils";
```

| Subfolder | Role |
| --- | --- |
| `libs/apis/` | Backend calls; one kebab-case module per resource (`orders.ts`), re-exported via `libs/apis/index.ts` |
| `libs/apis/models/` | Request/response types (`<resource>.model.ts`). Shared envelope types live in `src/general.d.ts` |
| `libs/constants/` | `ROUTES`, `APIS`, `LOCALES`, `STORAGE` — **no magic strings in UI** |
| `libs/schemas/` | Zod validation schema factories (when `hookform-zod` is installed) |
| `libs/fetcher/` | Shared Axios client + `configureTokenStorage` / `configureApiBaseUrl` (when `axios` is installed) |
| `libs/http-client.ts` | Shared Ky client + `configureTokenStorage` / `configureApiBaseUrl` (when `kyjs` is installed) |
| `utils/` | Pure helpers (`*.ts` + co-located `*.test.ts`), always imported via `@/utils` |

### `src/stores/`

Client/session UI state only (not server cache). One concern per file (`auth.store.ts`). Present when `zustand` is applied.

### `src/hooks/`

Cross-feature hooks only (e.g. `use-keyboard-height.ts`). Feature hooks stay in `src/app/features/<feature>/hooks/`.

### `src/configs/`

Bootstrap configuration modules (`env.ts`, `i18n.ts`). `env.ts` reads `process.env.EXPO_PUBLIC_*` via static dot-access only. `i18n.ts` initializes `i18next` + `react-i18next` without `localStorage` or browser language detectors.

### `src/assets/locales/<lang>/`

Same filenames and key trees in **every** language folder:

| File | Role |
| --- | --- |
| `common.json` | Shared cross-surface primitives (app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`) |
| `action.json` | Buttons / verbs |
| `field.json` | Form labels / placeholders |
| `message.json` | Success / error / empty / confirm messages |

Add every new key to **all** locales (`en`, `vi`, …). Reference as `namespace:KEY` (e.g. `field:API_URL`, `action:SWITCH_LANGUAGE`).
**Namespace boundary (hard gate):** Do **NOT** dump `field` keys (form labels, placeholders, column headers, filter/attribute names, entity/stat labels) into `common` to "save files" or "keep things flat." Keep `common` strictly for shared cross-surface primitives (app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`); if a project has zero fields yet, omit `field` (create-on-demand, no empty `.gitkeep` stubs). The legacy FE "everything in `common`" regression is already fixed — do not reintroduce it.

---

## Naming conventions

| What | Case | Example |
| --- | --- | --- |
| Folders | `kebab-case` | `orders/`, `order-card/` |
| Source files | `kebab-case` | `use-order-list.ts`, `main-layout.tsx` |
| Component / type identifiers | `PascalCase` | `OrderListScreen`, `MainLayout`, `OrderModel` |
| Hooks / functions | `camelCase` | `useOrderList`; file `use-order-list.ts` |

**Exceptions:** dotfiles / tooling (`package.json`, `app.json`, `babel.config.js`, `metro.config.js`, `tsconfig.json`, `.npmrc`), `index.ts`, locale `*.json` files.

| Artifact | Pattern | Example |
| --- | --- | --- |
| Feature screens | `<intent>.tsx` at feature root | `index.tsx`, `list.tsx`, `detail.tsx`, `login.tsx` |
| Navigator | `app/navigation/<area>.tsx` | `index.tsx`, `auth-navigator.tsx` |
| Screen layout shell | `layouts/<name>-layout.tsx` (exported via `layouts/index.ts`) | `main-layout.tsx` |
| Component folder | `kebab-case/` + `index.tsx` (or `<name>.tsx`) | `order-card/index.tsx` |
| API module | `kebab-case.ts` | `orders.ts` |
| Models | `<name>.model.ts` | `order.model.ts` |
| Schemas | `<name>.schema.ts` | `order.schema.ts` |
| Stores | `<name>.store.ts` | `auth.store.ts` |
| Unit tests | `<module>.test.ts` | `api.test.ts` |

**Never:** `App.tsx`, `HomeScreen.tsx`, `LoginPage.tsx`, `src/screens/`, `src/pages/`, `src/features/`, `src/api/`, `src/lib/`, `src/types/` as a junk drawer.

---

## TypeScript

Prefer **functional** style and **`type` aliases**, not `interface`.

```ts
type OrderFormValues = {
  title: string;
  quantity: number;
};
```

Use `interface` only for declaration merging (ambient `.d.ts`). Prefer `import type` for type-only imports. Colocate feature types under `src/app/features/<feature>/types/` or next to the module; shared API shapes live in `src/libs/apis/models/`.

---

## Placement decision tree

1. **A navigable screen?** → `src/app/features/<feature>/<intent>.tsx`
2. **UI only that feature uses?** → `src/app/features/<feature>/components/`
3. **Stack/tab navigator or route param types?** → `src/app/navigation/`
4. **Screen layout shell wrapping `SafeAreaView`?** → `src/layouts/`
5. **Reusable native UI primitive across features?** → `src/components/`
6. **Color, spacing, radius, or typography token?** → `src/theme/tokens.ts`
7. **API call, route/endpoint constant, Zod schema?** → `src/libs/` (and pure helpers → `src/utils/`)
8. **Session or UI global state?** → `src/stores/`
9. **Copy / translations?** → `src/assets/locales/<lang>/`

---

## New feature checklist

```text
[ ] Create src/app/features/<feature>/
[ ] Add index.tsx (and list.tsx / detail.tsx as needed)
[ ] Add route constant in src/libs/constants/routes/ (as const)
[ ] Add param type in src/app/navigation/types.ts and register screen in src/app/navigation/index.tsx
[ ] Add src/libs/constants/apis/ + src/libs/apis/<resource>.ts + models/<resource>.model.ts as needed
[ ] Feature hooks under src/app/features/<feature>/hooks/
[ ] Feature components under src/app/features/<feature>/components/
[ ] Locale keys in every language under src/assets/locales/
[ ] No cross-feature component imports, no HTML tags, no localStorage/window
[ ] kebab-case files; PascalCase component exports; type over interface
```

---

## Anti-patterns

| Don't | Do instead |
| --- | --- |
| `src/screens/` or `src/features/` | `src/app/features/<feature>/` (single feature root) |
| Web sidebar chrome in `src/layouts/` | `MainLayout` (`SafeAreaView` wrapper) in `src/layouts/` + navigators in `src/app/navigation/` |
| `src/api/` / `src/lib/` / `src/types/` | `src/libs/apis/` / `src/libs/` + `src/utils/` / `features/<f>/types/` or `src/general.d.ts` |
| `HomeScreen.tsx` / `App.tsx` filenames | `kebab-case.tsx` (`home/index.tsx`, `app/index.tsx`) + `PascalCase` export |
| Raw screen strings (`navigate("OrderDetail")`) | `CONSTANTS.ROUTES.ORDER_DETAIL` (`as const`) |
| HTML `<div>`, `<span>`, `<button>`, `<form>` | React Native `View`, `Text`, `Pressable`, `TextInput`, `<Controller>` |
| `window`, `document`, `localStorage` | Native-safe memory/SecureStore adapter (`configureTokenStorage`) |
| Dynamic `process.env[key]` | Static dot-access `process.env.EXPO_PUBLIC_*` in `src/configs/env.ts` |
| Hardcoded `http://localhost:3000` in `src/` | Active `.env` + key-only `.env.example`, read via `@/configs/env` |
| Inline styles with magic hex/numbers | `StyleSheet.create(...)` + `@/theme` tokens |
| `ScrollView` + `.map()` for long lists | `FlatList` / `SectionList` with stable `keyExtractor` |
| Importing another feature's `components/` | Promote shared UI to `src/components/` or logic to `src/libs/` / `src/utils/` |
| `interface` for props/models by default | `type` aliases |
| Feature-local `api.ts` inside `features/` | `src/libs/apis/<resource>.ts` + `models/<resource>.model.ts` |

---

## Feature Scaling, `as const` Constants & Dependency Rules

- **Clean blank start & single feature root:** No dummy `feature-a`, `feature-b`, or `overview` modules. Create each real domain **only** under `src/app/features/<feature>/` and register screens in `src/app/navigation/`.
- **Constants-First (`as const`) Rule:** Define fixed statuses, tabs, route names, and enums as `as const` objects/arrays in `src/libs/constants/` or `src/app/features/<feature>/constants/`, deriving `type` aliases from them (`export type Status = (typeof STATUSES)[number]`).
- **Clean Naming & Scaling (~200–250 lines):** Use specific `kebab-case` filenames (`order-status.ts`, `task-filters.ts`). Ban vague `-helpers.ts` or `misc/` catch-alls. Split files exceeding ~200–250 lines into focused sub-modules.
- **Dependency Direction:** Keep `src/libs/`, `src/utils/`, and `src/theme/` free of feature or screen imports, keep `src/components/` free of API calls, and keep features decoupled from unrelated features.
- **No monolithic feature dumps:** Never dump multi-screen flows inside a single flat `features/<domain>/components/` folder; split navigable screens to feature root files and register them in `src/app/navigation/`.

---

## Related

- Expo CNG, Bare RN guardrails & Hermes runtime rules → [.agents/skills/react-native/SKILL.md](../react-native/SKILL.md)
- Pragmatic module, hook & component design → [.agents/skills/solid/SKILL.md](../solid/SKILL.md)
- Forms → a form recipe (`hookform-zod`) adds its skill under `.agents/skills/`
