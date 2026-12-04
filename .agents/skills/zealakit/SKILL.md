---

name: zealakit
description: >-
Zealakit repo architecture: recipe-based scaffolding CLI (templates, recipes,
overlays, registry, scaffolder, monitor). Use when working in this repository
root — editing apps/, packages/, templates/, recipes/, scripts/, or monitor/ —
or when asking where files belong, how scaffolding works, or how to extend the
kit. Not for coding inside a generated consumer app.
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
| `apps/cli/`                | Commander CLI entry, prompts, info, preview, add, outdated, external, stack  |
| `apps/api/`                | Public programmatic API (`zealakit/api`)                                     |
| `apps/mcp/`                | Model Context Protocol server (`zealakit mcp`, JSON-RPC 2.0 over stdio)      |
| `packages/core/`           | Ecosystem-independent engine (scaffold, compat, registry catalog, contracts) |
| `packages/ecosystem-node/` | Node (TS/JS) templates+recipes registry, npm manifest adapter                |
| `packages/ecosystem-go/`   | Go templates + recipes registry + toolchain detection                        |
| `packages/ecosystem-python/` | Python templates + recipes registry + `uv`/Python toolchain detection      |
| `templates/node/<id>/`     | Base Node apps shipped with the kit                                          |
| `templates/go/<id>/`       | Go base templates (`stdlib-api`, `gin-api`, `stdlib-worker`)                 |
| `templates/python/<id>/`   | Python base templates (`fastapi-api`, `python-worker`)                       |
| `recipes/node/<id>/`       | Optional Node layers applied on top of a template                            |
| `recipes/go/<id>/`         | 9 Go recipes (`postgres`, `mysql`, `mongodb`, `sqlc`, `goose`, `redis`, `docker-go`, `docs-go`, `github-actions-go`) |
| `recipes/python/<id>/`     | Python recipes (`sqlalchemy`, `alembic`, `postgres-python`, `docker-python`, `github-actions-python`) |
| `schema/`                  | JSON Schemas (`zealakit.schema.json`, `zealakit-stack.schema.json`, `recipe.schema.json`, `stack-result.schema.json`, etc.) |
| `scripts/`                 | Kit tooling (test runner, pack smoke, pack dotfiles, release, skill sync)    |
| `tests/`                   | `unit/` + in-process `scaffold/` tests (`pnpm test`)                         |
| `monitor/`                 | Internal dependency dashboard (`pnpm monitor`)                               |
| `dist/`                    | Built CLI + API (`tsup` + `tsc`) — do not hand-edit                          |

Published package (root `zealakit`): `dist` + `templates` + `recipes` + `schema`. Workspace packages are private and bundled into `dist/`.

## Packages

### `@zealakit/core`

| Area                      | Role                                                                         |
| ------------------------- | ---------------------------------------------------------------------------- |
| `constants/` / `types.ts` | Scopes, UI frameworks, categories, ecosystems, discovery enums, config types |
| `profiles/`               | Discovery Template/Recipe profiles + validation                              |
| `discovery/`              | Questionnaire + matching/scoring engine                                      |
| `info/`                   | Shared metadata query layer (`getInfo`, filters, `INFO_SCHEMA_VERSION`)      |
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
| `index.ts`                                | Commander entry; registers Node, Python + Go ecosystems then `parseAsync` |
| `doctor.ts`                               | `zealakit doctor` — Node, Python + optional Go environment check          |
| `create.ts` / `prompts.ts`                | `zealakit create` (root scaffold form was removed)                        |
| `add.ts` / `outdated.ts`                  | `zealakit add` & `zealakit outdated` for existing projects and stacks     |
| `external.ts` / `stack.ts`                | External recipe loading (`github:` / path) and stack workspace planning   |
| `discovery/`                              | Project Discovery UI (`create --discover`)                                |
| `info.ts` / `preview.ts` / `manifest.ts`  | Metadata, dry-run, kit package.json                                       |

Imports use ESM `.js` extensions in TypeScript source (`from "./types.js"`).

## Templates

- Registered in `packages/ecosystem-node/src/registry/templates.ts`.
- Folder: `templates/<path>/` where `path` is `node/<id>`.
- `overlay` defaults to `id` via `getTemplateOverlayId()` — recipe overlay folder under `recipes/node/*/overlays/<overlay>/`.
- Current templates: `vite-react` / `vite-vue` / `vite-svelte` / `astro-react-client` (`client`), `astro-react-hybrid` / `next` / `nuxt` (`hybrid`), `nest` / `hono` (`server`).
- Template-owned agent docs live under that template (`.agents/`, `AGENTS.md`) and ship into generated apps — **do not confuse with this kit’s root skills**.
- Everywhere agent skills/rules live in **`.agents/`**. **`.cursor`** is always a **symlink → `.agents`** (Cursor IDE compatibility).

## Recipes

Layout under `recipes/node/<id>/`:

```
recipes/node/<id>/
  shared/           # copied for every template
  overlays/<overlay>/  # e.g. vite-react, next — required if overlays/ exists
  scaffold/agent-entry.md  # lines inserted into generated AGENTS.md / CLAUDE.md
  .agents/          # skills/rules copied into the generated app
  .cursor -> .agents  # symlink only — do not store real content here
  …other files…    # copied unless inside shared|overlays|scaffold
```

Copy order in `copyRecipe` (`packages/core/src/scaffold/copy.ts`):

1. Recipe root (excluding meta dirs)
2. `shared/`
3. `overlays/<overlayId>/` (must exist if `overlays/` is present)

Templates with `srcDir` other than `src` (**`nuxt`** → `app/`): after each recipe copy the scaffolder folds any recipe `src/` tree into `srcDir` and deletes `src/`.

Registry fields (`RecipeConfig`): `packages`, `devDependencies`, `overlayPackages` / `overlayDevDependencies`, `scripts`, `fileTransforms`, `exclusive`, `default`, `supportedScopes`, `uiFrameworks`, `category` (one or many), `hint`, `finalize`, optional `path` (defaults via `defineRecipe` to `node/<id>`).

- `uiFrameworks` (e.g. `["react"]`) restricts a recipe to templates with that `uiFramework`; omit for framework-agnostic recipes. Never hardcode recipe ids in prompts/validation.
- `supportedScopes` is matched strictly (`hybrid` does **not** accept `server`-only recipes). ORM recipes list both `server` and `hybrid`; hybrid prompts / dry-run / scaffold print a small-project caveat (prefer a dedicated backend framework for production APIs).
- `fileTransforms` keys may be template id **or** overlay id. Failed pattern match throws.
- `finalize(targetDir)` runs after all recipes are copied (e.g. Biome drops nested `root: false`).
- npm never packs `.gitignore`: `prepack` ships templates' `_gitignore`, the scaffolder renames it back.

Categories / scopes / discovery enums: always use / extend `packages/core/src/constants/` — never duplicate string unions elsewhere.

## Coding conventions (kit)

- TypeScript ESM, strict; prefer `type` over `interface` when either works.
- Match existing style in the file you edit; minimal diffs.
- Recipe version pins live in `packages/ecosystem-node/src/registry/recipes/<id>.ts` (and template `package.json` for base deps).
- After scaffold-behavior changes run `pnpm test` (seconds; filter with `pnpm test next mui`). `pnpm test:pack` is the release smoke test for the packed tarball.
- Dependency UI for the kit: `pnpm monitor` → http://127.0.0.1:4177 (root, apps, packages, Node templates, recipe registry; package.json updates run `pnpm install` and roll back on failure; recipe updates edit `registry/recipes/<id>.ts`). See `monitor/README.md`.

## Do / don’t

| Do                                                                          | Don’t                                                      |
| --------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Register templates/recipes in `packages/ecosystem-node/src/registry/`       | Add a template folder without registry entry               |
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
- Rule: [.agents/rules/zealakit.mdc](../../rules/zealakit.mdc)
