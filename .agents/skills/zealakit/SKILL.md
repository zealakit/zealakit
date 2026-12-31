---
name: zealakit
description: >-
  Zealakit repo architecture: recipe-based scaffolding CLI (templates, recipes,
  overlays, registry, scaffolder, compliance engine, monitor). Use when working
  in this repository root — editing packages/, internal/, templates/, recipes/,
  scripts/, or monitor/ — or when asking where files belong, how scaffolding
  works, or how to extend the kit. Not for coding inside a generated consumer app.
---

# Zealakit

This repo is the **scaffolding kit**, not an end-user app. Agents must keep
kit conventions consistent across chats.

## What it is

CLI (`zealakit`) that copies a **template**, then applies **recipes** (packages,
files, transforms, agent entries) into a new project.

```
template → recipes (shared + overlay) → merge package.json → fileTransforms → agent-entry
```

## Top-level layout

| Path                       | Role                                                                         |
| -------------------------- | ---------------------------------------------------------------------------- |
| `packages/cli/` | Commander CLI entry, prompts, info, check, add, doctor, outdated, external, stack, skill |
| `internal/api/` | Public programmatic API (`zealakit/api`) |
| `internal/mcp/` | Model Context Protocol server (`zealakit mcp`, JSON-RPC 2.0 over stdio) |
| `internal/core/` | Ecosystem-independent engine (scaffold, compat, registry catalog, check, contracts) |
| `packages/pack-coding/ecosystems/node/` | Node (TS/JS) templates+recipes registry, npm manifest adapter                |
| `packages/pack-coding/ecosystems/go/`   | Go templates + recipes registry + toolchain detection                        |
| `packages/pack-coding/ecosystems/python/` | Python templates + recipes registry + `uv`/Python toolchain detection      |
| `packages/pack-coding/ecosystems/rust/` | Rust templates + recipes registry + `rustc`/`cargo` toolchain detection    |
| `packages/pack-coding/ecosystems/godot/` | Godot 4 template (`scope: "game"`) + `project.godot` manifest adapter       |
| `templates/node/<id>/`     | Base Node apps shipped with the kit                                          |
| `templates/go/<id>/`       | Go base templates (`stdlib-api`, `gin-api`, `stdlib-worker`)                 |
| `templates/python/<id>/`   | Python base templates (`fastapi-api`, `worker`, `analytics`, `ai-rag`, `ai-agent`, `ml-inference`) |
| `templates/rust/<id>/`     | Rust base templates (`file-io`, `cli-worker`, `axum-api`, `actix-api`, `wasm-core`, `tauri-app`, `gpui-app`, `embedded-mcu`, `esp-app`, `edge-linux`) |
| `templates/game/<id>/`     | Game base templates (`godot`, `bloom`)                                       |
| `recipes/node/<id>/`       | Optional Node layers applied on top of a template                            |
| `recipes/go/<id>/`         | 13 Go recipes (`postgres`, `mysql`, `mongodb`, `sqlc`, `goose`, `redis`, `eventbus-go`, `eventbus-redis-go`, `grpc-go`, `realtime-go`, `go-auth`, `docker-go`, `docs-go`) |
| `recipes/python/<id>/`     | 10 Python recipes (`sqlalchemy`, `alembic`, `postgres-python`, `eventbus-python`, `eventbus-redis-python`, `grpc-python`, `realtime-python`, `graphql-python`, `docker-python`, `docs-python`) |
| `recipes/rust/<id>/`       | Rust recipes (`sqlx`, `sea-orm`, `rust-auth`, `eventbus-rust`, `grpc-rust`, `realtime-rust`, `graphql-rust`, etc.) |
| `recipes/_shared/<skill>/` | Canonical shared skills (`repo-docs`, `solid`, `clean-architecture`, `game-architecture`, `sql-schema`) synced via `pnpm sync:skills` / `pnpm check:skills` |
| `schema/` | JSON Schemas (`zealakit.schema.json`, `check.schema.json`, `recipe.schema.json`, etc.) |
| `skills/zealakit/` | Bundled consumer agent skill installed via `zealakit skill install` |
| `scripts/` | Kit tooling (test runner, pack smoke, pack dotfiles, release, skill sync) |
| `tests/` | `unit/` + in-process `scaffold/` tests (`pnpm test`) |
| `monitor/` | Internal dependency dashboard (`pnpm monitor`) |
| `dist/` | Built CLI + API (`tsup` + `tsc`) — do not hand-edit |

Published packages (6 targets): root `zealakit` (`dist` + `templates` + `recipes` + `skills` + `schema`) plus `packages/{sdk,pack-uxui,pack-coding,pack-multimedia,pack-3d}`. `internal/*` and `packages/cli` remain `"private": true`. 31 templates span Node (10), Go (3), Python (6), Rust (10), and Game (2: `godot`, `bloom`).

## Packages

### `@zealakit/core`

| Area                      | Role                                                                         |
| ------------------------- | ---------------------------------------------------------------------------- |
| `constants/` / `types.ts` | Scopes, UI frameworks, categories, ecosystems, config & check rule types     |
| `info/`                   | Shared metadata query layer (`getInfo`, filters, `INFO_SCHEMA_VERSION`)      |
| `project/check.ts`        | Offline Project Structure & Compliance Engine (40+ diagnostic codes + safe `--fix`) |
| `prompts/`                | `STEPS_BY_SCOPE` interactive create flow metadata                            |
| `compat.ts`               | Can recipe X go on template Y?                                               |
| `resolve-recipes.ts`      | Expand `dependsOn`, cycles, order                                            |
| `registry/`               | Mutable catalog (`registerTemplate` / `registerRecipe`)                      |
| `scaffold/`               | plan → stage → validate → commit; paths; transforms                          |
| `scaffold/manifest.ts`    | `ManifestAdapter` contract (plan/apply merges, project name)                 |
| `validation/`             | Recipe/template/target checks (project name via adapter)                     |

### `@zealakit/ecosystem-node`

| Area                       | Role                                                        |
| -------------------------- | ----------------------------------------------------------- |
| `registry/templates.ts`    | Node template list (`path: node/<id>`)                      |
| `registry/recipes/<id>.ts` | One module per recipe (`defineRecipe`; monitor edits these) |
| `manifest/`                | npm `package.json` merge + conflict plan                    |
| `index.ts`                 | `registerNodeEcosystem()`                                   |

### `@zealakit/ecosystem-go`

| Area                    | Role                                                          |
| ----------------------- | ------------------------------------------------------------- |
| `detect.ts`             | `detectGoEnvironment()` — PATH lookup, `go version`, `go env` |
| `version.ts`            | Parse/compare Go versions numerically                         |
| `registry/templates.ts` | Go template list (`path: go/<id>`, `ecosystem: "go"`)         |
| `index.ts`              | `registerGoEcosystem()`                                       |

### `@zealakit/ecosystem-python`

| Area                    | Role                                                                |
| ----------------------- | ------------------------------------------------------------------- |
| `detect.ts`             | `detectPythonEnvironment()` — `uv` and `python3`/`python` detection |
| `registry/templates.ts` | Python template list (`path: python/<id>`, `ecosystem: "python"`)   |
| `registry/recipes/`     | Python recipes (`sqlalchemy`, `alembic`, `postgres-python`, etc.)   |
| `index.ts`              | `registerPythonEcosystem()`                                         |

### `@zealakit/cli`

| File                                      | Role                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------- |
| `index.ts`                                | Commander entry; registers Node, Go, Python, Rust & Godot ecosystems then `parseAsync` |
| `doctor.ts` / `check.ts` | `zealakit doctor` + `zealakit check` structure/compliance verification |
| `create.ts` / `prompts.ts` | `zealakit create` (root scaffold form was removed) |
| `add.ts` / `outdated.ts` | `zealakit add` & `zealakit outdated` for existing projects and stacks |
| `external.ts` / `stack.ts` | External recipe loading (`github:` / path) and stack workspace planning |
| `skill-commands.ts` / `json-output.ts` | Consumer skill installer (`zealakit skill install`) and `--json` envelopes |
| `info.ts` / `preview.ts` / `manifest.ts` | Metadata, dry-run, kit package.json |

Imports use ESM `.js` extensions in TypeScript source (`from "./types.js"`).

## Templates

- Registered in `packages/pack-coding/ecosystems/{node,go,python,rust,godot}/src/registry/templates.ts`.
- Folder: `templates/<path>/` where `path` is `<ecosystem>/<id>` (or `game/<id>` for `scope: "game"` templates).
- `overlay` defaults to `id` via `getTemplateOverlayId()` — recipe overlay folder under `recipes/<ecosystem>/*/overlays/<overlay>/`.
- Current templates: Node (`vite-react`, `vite-vue`, `vite-svelte`, `astro-react-client`, `astro-react-hybrid`, `next`, `nuxt`, `nest`, `hono`, `react-native`), Go (`stdlib-api`, `gin-api`, `stdlib-worker`), Python (`fastapi-api`, `worker`, `analytics`, `ai-rag`, `ai-agent`, `ml-inference`), Rust (`file-io`, `cli-worker`, `axum-api`, `actix-api`, `wasm-core`, `tauri-app`, `gpui-app`, `embedded-mcu`, `esp-app`, `edge-linux`), Game (`godot`, `bloom`).
- Template-owned agent docs live under that template (`.agents/`, `AGENTS.md`) and ship into generated apps — **do not confuse with this kit’s root skills**. All 31 templates receive synced `solid` skills from `recipes/_shared/` (`clean-architecture` for backend/hybrid/Python/Rust; `game-architecture` for `scope: "game"`), and template-specific skills follow business-/pattern-first, version-agnostic, DDD-preserving conventions.
- Everywhere agent skills/rules live in **`.agents/`**. **`.cursor`** is always a **symlink → `.agents`** (Cursor IDE compatibility).

## Recipes

Layout under `recipes/<ecosystem>/<id>/` (`recipes/_shared/<skill>/` holds canonical shared skills):

```
recipes/node/<id>/
  shared/           # copied for every template
  overlays/<overlay>/  # e.g. vite-react, next — required if overlays/ exists
  scaffold/agent-entry.md  # lines inserted into generated AGENTS.md / CLAUDE.md
  .agents/          # skills/rules copied into the generated app
  .cursor -> .agents  # symlink only — do not store real content here
  …other files…    # copied unless inside shared|overlays|scaffold
```

Copy order in `copyRecipe` (`internal/core/src/scaffold/copy.ts`):

1. Recipe root (excluding meta dirs)
2. `shared/`
3. `overlays/<overlayId>/` (must exist if `overlays/` is present)

Templates with `srcDir` other than `src` (**`nuxt`** → `app/`): after each recipe copy the scaffolder folds any recipe `src/` tree into `srcDir` and deletes `src/`.

Registry fields (`RecipeConfig`): `manifest` (`RecipeManifest`: Node `packages`/`devDependencies`/`overlayPackages`/`overlayDevDependencies`/`scripts`, Go `goModules`, Python `dependencies`/`devDependencies`/`scripts`), `dependsOn`, `requiresAnyOf`, `ecosystem`, `external`, `structure` (`StructureRuleSet`), `exclusive`, `default`, `supportedScopes`, `uiFrameworks`, `category` (one or many), `hint`, `finalize`, optional `path`. Node's `defineRecipe` keeps the flat package/script authoring shape.

- `uiFrameworks` (e.g. `["react"]`) restricts a recipe to templates with that `uiFramework`; omit for framework-agnostic recipes. Never hardcode recipe ids in prompts/validation.
- `supportedScopes` is matched strictly (`hybrid` does **not** accept `server`-only recipes). ORM recipes list both `server` and `hybrid`; hybrid prompts / dry-run / scaffold print a small-project caveat (prefer a dedicated backend framework for production APIs).
- `fileTransforms` keys may be template id **or** overlay id. Failed pattern match throws.
- `finalize(targetDir, context)` runs after all recipes are copied (receives `FinalizeContext`; e.g. Biome drops nested `root: false`).
- npm never packs `.gitignore`: `prepack` ships templates' `_gitignore`, the scaffolder renames it back.

Categories / scopes / UI framework / ecosystem enums: always use / extend `internal/core/src/constants/` — never duplicate string unions elsewhere.

## Coding conventions (kit)

- Node `>=22.12.0`, `pnpm`, TypeScript ESM, strict; prefer `type` over `interface` when either works.
- Match existing style in the file you edit; minimal diffs.
- Recipe version pins live in `packages/pack-coding/ecosystems/node/src/registry/recipes/<id>.ts` (and template `package.json` for base deps).
- Verify before finishing: `pnpm check` (Oxlint + Oxfmt), `pnpm typecheck`, `pnpm check:skills`, `pnpm docs:check`, `pnpm check:exports`, and `pnpm test` (`pnpm test:go`, `pnpm test:python`, `pnpm test:pack` when relevant).
- Dependency UI for the kit: `pnpm monitor` → http://127.0.0.1:4177 (root, apps, packages, Node templates, recipe registry; package.json updates run `pnpm install` and roll back on failure; recipe updates edit `registry/recipes/<id>.ts`). See `monitor/README.md`.

## Do / don’t

| Do                                                                          | Don’t                                                      |
| --------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Register templates/recipes in `packages/pack-coding/ecosystems/{node,go,python,rust}/src/registry/` | Add a template folder without registry entry |
| Put cross-template recipe files in `shared/`                                | Put Next-only wiring in `shared/`                          |
| Add an overlay per supported family (`vite-react`, `next`, `nest`)          | Assume missing overlay is OK if `overlays/` exists         |
| Keep kit root `.agents/` (+ `.cursor` → `.agents`) for zealakit maintainers | Put kit maintainer docs only under `templates/*`           |
| Put skills/rules under `.agents/`                                           | Put real files only under `.cursor/` (must stay a symlink) |
| Derive types from `constants/`                                              | Hardcode scope/category lists in monitor or prompts        |
| Express compatibility via `scope` / `framework` / overlays (`compat.ts`)    | Special-case recipe or template ids in prompts/validation  |
| Keep core free of ecosystem imports                                         | Import `@zealakit/ecosystem-*` from core                   |

## Extending the kit

Detailed checklists: [extending.md](extending.md).

## Related

- Root agent entry: [AGENTS.md](../../../AGENTS.md)
- SOLID design: [.agents/skills/solid/SKILL.md](../solid/SKILL.md)
- Clean Architecture: [.agents/skills/clean-architecture/SKILL.md](../clean-architecture/SKILL.md)
- Rule: [.agents/rules/zealakit.mdc](../../rules/zealakit.mdc)
