# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Complete command reference, configuration rules, and exit codes for `zealakit` (`v1.0.0-beta.13`).

## Requirements

- **Node.js 22.12+** for the CLI (`nuxt` template requires Node.js 22.22+).
- **Optional ecosystem toolchains:** Go 1.22+ · Python 3.11+ & [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust for native `bloom` builds.

## Command Map

| Group                        | Commands                                         |
| ---------------------------- | ------------------------------------------------ |
| Scaffolding                  | `create`, `add`, `recipe`                        |
| Audit & maintenance          | `check`, `deps`, `outdated`, `doctor`            |
| Analytic & workflow          | `analyze`, `plan`, `review`, `workflow`          |
| Satellites & setup           | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills, tools & integrations | `skill`, `tools`, `mcp`, `info`                  |

---

## Scaffolding

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| Option | Description |
| --- | --- |
| `-t, --template <id>` | Base template id (default: `vite-react`) |
| `-w, --with <recipes>` | Comma-separated recipe IDs (e.g. `oxc,zustand`) |
| `--ui <recipe>` | UI library recipe id (or `none`; e.g. `react-native-reusables` includes `nativewind`) |
| `--styling <recipe>` | Styling recipe id (or `none`) |
| `-y, --yes` | Non-interactive; rejects non-empty targets (needs a project name) |
| `--force` | Overwrite a non-empty target directory |
| `--pm <manager>` | `npm`, `pnpm`, `yarn`, or `bun` (monorepos default to `pnpm`) |
| `--install` / `--no-install` | Run dependency install (`go mod tidy` / `uv sync`); off with `-y` unless `--install` |
| `--git` / `--no-git` | Run `git init` and initial commit; off with `-y` unless `--git` |
| `--no-manifest` | Skip writing `zealakit.json` |
| `--config <file>` | Load `defaults` from an explicit JSON file |
| `--stack <members>` | Multi-app topology (e.g. `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (default, Node workspace) or `polyrepo` (cross-ecosystem sibling repos) |
| `--turbo` | Opt in to Turborepo (`turbo.json`) for monorepos |
| `--in-place` / `--here` | Scaffold into the current directory instead of `<project-name>/` |
| `--trust-external` | Allow fetching external path/`github:` recipes non-interactively |
| `--dry-run` | Preview without writing (`0` ready, `3` blocked) |
| `--json` | Emit one JSON envelope on stdout with empty stderr (requires `-y`, `-w`, `--ui`, `--styling`, `--dry-run`, or `--stack`) |
| `-h, --help` / `-V, --version` | Show help or version |

**Behavior:** Names follow npm rules (lowercase, no spaces). Conflicting or invalid recipes fail before any write. Output is staged in a temp directory, validated, then committed atomically.

### `zealakit add <recipes...> [options]`

Add recipes to an existing project (requires `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

Edited files are never silently overwritten — conflicts report patches to apply manually (or pass `--overwrite-files`). Refuses a dirty git tree without `--force`. Flags: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

Author and validate data-only external recipes (no executable code). See [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md).

`zealakit recipe resolve <intent> --json` chooses a compatible recipe for an intent in an existing project. `fetch-client` can resolve to `axios`. `relational-storage` can resolve to `drizzle-orm` only on a compatible template. Preview with `zealakit add <recipe> --dry-run` before applying. The [feature walkthrough](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.en-US.md) shows the checked Contact Desk commands.

---

## Audit & Maintenance

### `zealakit check [dir]`

Offline compliance audit covering structure, `zealakit.json`, dependencies, `.env` / key-only `.env.example`, localization namespaces/LFS (for `scope: game`), and agent skills:

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

Also checks stack workspace members (or `--app <name>`). Exits `0` when compliant, `3` on errors or missing `zealakit.json`.

### `zealakit deps`

Read-only, opt-in dependency audit and staged upgrade planning across Node, Go, Python, and Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Never edits manifests/lockfiles or runs installs; routes lifecycle scripts and external metadata through `preInstallGate` and requires explicit user confirmation before any upgrade command.

### `zealakit outdated` & `zealakit doctor`

- **`zealakit outdated`**: Compares declared ranges against the installed kit without editing files (`--cwd`, `--json`).
- **`zealakit doctor`**: Probes Node/Go/Python (`uv`) toolchains; inside a generated project, attaches compliance `diagnostics[]`, `.env` checks, `.cursor -> .agents`, and installed deps. Exits `3` on failure.

---

## Analytic & Workflow

Zero-LLM, offline commands emitting deterministic `--json` or `--prompt` packets (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

Unified discovery and business-analysis packet:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` creates missing starter artifacts under `docs/product/` without overwriting existing files.

### `zealakit plan`

Phased Product Factory plan packet (separate from `create --dry-run`):

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` scaffolds master `docs/product/plan.md` plus `docs/product/plans/01-foundation.md`.

### `zealakit review`

Offline isolated review combining security checks, manifest/license checks, doc/drift inspection, `zealakit check`, and git state (`review-report.md`):

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Fails closed with exit `3` on `P0`/security blockers. Includes `resourceBudget` computed from host RAM/CPU.

Artifact commands are separate from the review report. Preview with `zealakit review --init-artifacts F-EXPORT --dry-run`, write the inventory with the same command without `--dry-run`, then run `zealakit review --check-artifacts --feature F-EXPORT`. Accept a passing artifact with `zealakit review --record-artifact <id>`. Screenshot and video also need a human `--approve-creative`. See [Check deliverables](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.en-US.md).

### `zealakit workflow [spec...]`

Thin orchestrator delegating to `/zlk-*` across software and media/3D branches with one shared `analyze` root, zero-folder defaults (never creates `.zlak-flow/`), `none` for unlisted steps, and `default model` fallback:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

Inline shorthand accepts `-`, `,`, `;`, `|`, `->`, and newlines interchangeably. Key flags:

| Option | Description |
| --- | --- |
| `--spec <text>` | Inline step/model shorthand or prompt |
| `--branch <mode>` | `software` (default), `media`, or `both` |
| `--steps <list>` | Comma-separated active steps (`analyze,design,plan,coding,media,review,commit`), `all`, or `none` |
| `--coder <profile>` / `--model <id>` | Workflow-level coder or model override |
| `--step-models <map>` | Per-step model overrides (`step=model,step2=model2`) |
| `--review-deep` | Delegate review to `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | Loop cap (ceiling: `5`) and current iteration (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | Sub-agent cap and weight tier (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | Default `off` (non-stop); `per-step` pauses after each active step |
| `--approve <gate>` | Approve `commit`, `media-export`, or `step:<step>` (repeatable) |
| `--external-export` / `--user-prompt <text>` | Require export approval / detect per-step prompt intent |
| `--dry-run` / `--json` / `--prompt` | Preview without mutating or emit structured packets |
| `--summary` / `--feature <id>` | Compact feature handoff; both flags are required together. `--json` without `--summary` exits `2` |

---

## Satellites & Setup

On-demand satellite packs print a 3-option confirmation prompt (exit `3`) when not installed — never auto-installed:

- **`zealakit uxui`** — text-only UX/UI specs (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — offline specs, storyboards, cue sheets & QA (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — 3D scene hierarchy, PBR/LOD budgets & audit (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — shows the packs already installed, then adds missing packs and removes packs that are no longer selected. `--all` keeps every pack. `--packs` keeps the comma-separated list. `--packs none` removes every pack that setup installed. `--dry-run` prints the add and remove plan and changes nothing.

---

## Skills, Tools, MCP & Info

### `zealakit skill`

Install the bundled router skill into `.agents/skills/zealakit/` (symlinked to `.cursor -> .agents`) and manage the 8 opt-in progressive skills (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`):

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

Install the bundled host plugin. `zealakit plugin install` installs every detected host. A host name installs one of `claude`, `codex`, `dsh`, `antigravity`, or `grok`. Run the same command again to refresh an installed plugin. `--force` reinstalls a host plugin that is already present.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (Lighthouse Catalog)

Opt-in, read-only discovery for curated external tools (`graphify`, `archify`, `dify`, `sculta`). Skip proactive lookups when an equivalent tool/skill is active unless requested or running the pre-install security gate:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` looks for an existing 3D plugin, skill, or tool. If one is present, use it. If none is present, suggest Sculta. Zealakit does not install Sculta.

### `zealakit mcp` & `zealakit info`

- **`zealakit mcp --root <dir>`**: Runs the root-confined stdio MCP server (`--read-only`, `--allow-network`, `--allow-destructive`). See [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md).
- **`zealakit info --json`**: Emits templates, recipes, ecosystems, categories, and compatibility rules (`schemaVersion: 5`). Filters (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) combine with AND semantics. Pass `--protocol --json` for Satellite Protocol v1 status.

---

## Configuration (`zealakit.json` & Defaults)

Generated projects record `kitVersion`, `template`, `recipes`, `requestedRecipes`, and `createdAt` in `zealakit.json` (`--no-manifest` skips it). CLI defaults load from `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json`, or `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit Codes

| Code | Meaning                                                      |
| ---- | ------------------------------------------------------------ |
| `0`  | Success, or interactive prompt cancelled                     |
| `1`  | Unexpected internal error                                    |
| `2`  | Invalid usage (unknown flag, bad value, conflicting recipes) |
| `3`  | Validation, compatibility, security gate, or `check` failure |

Exit codes are part of the stability contract — see [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md).
