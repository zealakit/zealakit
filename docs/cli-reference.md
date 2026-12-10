# Zealakit CLI Reference

Full command reference, configuration rules, and exit codes for `zealakit`.

## Requirements

- **Node.js 22.12+** for the CLI (`nuxt` template requires Node.js 22.22+).
- **Go 1.22+** for Go templates (optional for other ecosystems).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** for Python templates (optional for other ecosystems).
- **Rust (`rustup` / `cargo`)** for Rust templates and `tauri-shell` (optional for other ecosystems).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| Option                       | Description                                                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | Choose a base template yourself (default: `vite-react`)                                                                                        |
| `-w, --with <recipes>`       | Comma-separated recipe IDs (e.g. `oxc,zustand`)                                                                                                |
| `-y, --yes`                  | Non-interactive; refuses a non-empty target (needs a project name)                                                                             |
| `--force`                    | Overwrite a non-empty target directory without asking                                                                                          |
| `--pm <manager>`             | `npm`, `pnpm`, `yarn` or `bun` for install and next steps (default: detected; monorepos default to `pnpm`)                                     |
| `--install` / `--no-install` | Install dependencies after generating (`go mod tidy` / `uv sync`). Asked when interactive; off with `-y`                                       |
| `--git` / `--no-git`         | `git init` and an initial commit. Asked when interactive; off with `-y`                                                                        |
| `--no-manifest`              | Do not write `zealakit.json` into the project                                                                                                  |
| `--config <file>`            | Load `defaults` from an explicit config JSON file                                                                                              |
| `--stack <members>`          | Multi-app topology (e.g. `web=next,api=hono`)                                                                                                  |
| `--mode <mode>`              | Multi-app topology for `--stack`: `monorepo` (default, Node workspace) or `polyrepo` (cross-ecosystem sibling repos)                           |
| `--turbo`                    | Opt in to Turborepo (`turbo.json`) for monorepo scaffolds                                                                                      |
| `--in-place` / `--here`      | Scaffold into the current directory instead of creating `<project-name>/`                                                                      |
| `--trust-external`           | Trust and fetch external path/`github:` recipes non-interactively                                                                              |
| `--json`                     | Non-interactive only (needs `-y`, `-w`, `--dry-run`, or `--stack`): one JSON result or `{ ok: false, error }` envelope on stdout, empty stderr |
| `--dry-run`                  | Preview the plan without writing files                                                                                                         |
| `-h, --help`                 | Show help                                                                                                                                      |
| `-V, --version`              | Show version                                                                                                                                   |

### Rules

- Project names follow npm naming (lowercase, no spaces) and cannot use reserved Windows/ecosystem module names.
- Existing non-empty folders ask before overwrite; with `-y` they are rejected unless `--force`.
- Invalid or conflicting recipes are rejected **before** any files are written.
- Generation stages into a temp directory, validates the result, then commits — a failed run does not leave a half-written new project.
- `--dry-run` uses the same resolution and validation as a real run, prints a preview, and exits `0` when ready or `3` when blocked.

---

## `zealakit check`

Verify structural, manifest, dependency, `.env` / key-only `.env.example`, i18n, layout shell, and AI-agent skill/doc compliance against `zealakit.json` (offline by default):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Exits `0` when compliant and `3` on compliance errors or missing `zealakit.json`. Also checks every stack workspace member or `--app <name>`.

---

## `zealakit skill`

Install Zealakit's bundled agent skill (`skills/zealakit/SKILL.md` and `reference.md`) into `.agents/skills/zealakit/` (and `.cursor -> .agents` symlink) and manage progressive skills (`grill-me`, `design-patterns`, `system-design`):

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. caveman)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
```

---

## `zealakit tools` (Lighthouse Catalog)

Browse curated external developer tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) and track upstream releases with a local TTL cache (`3`/`7`/`30` days, default `7`) and offline fallback (never auto-installed into host harness configs):

```bash
zealakit tools list
zealakit tools guide open-code-review
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

Add recipes to an existing project (requires `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add github-actions -y --json        # non-interactive, machine-readable
```

`add` regenerates with and without the new recipes and applies only the difference. Files you edited are never silently overwritten: conflicts are listed with patches to apply manually (or pass `--overwrite-files`). Refuses a dirty git tree unless `--force` is passed. Options: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: Compares declared dependency ranges against the current kit (`package | project | kit | source | status`, or `--json`) without modifying files.
- **`zealakit doctor`**: Inspects Node/Go/Python (`uv`) toolchains; inside a generated project, attaches compliance `diagnostics[]`, `.env` vs `.env.example`, `.cursor -> .agents`, and installed dependencies. Failures exit `3`.
- **`zealakit info --json`**: Prints templates, recipes, ecosystems, categories, and compatibility rules (`schemaVersion: 5`). Filters (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) combine with AND semantics.

---

## Configuration (`zealakit.json` & Defaults)

Every generated project records `kitVersion`, `template`, `recipes`, `requestedRecipes`, and `createdAt` in `zealakit.json`. `$schema` points to `./node_modules/zealakit/schema/zealakit.schema.json` when present locally, or falls back to the `kitVersion`-pinned schema URL. Disable with `--no-manifest`.

Defaults load from `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json`, and `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| Code | Meaning                                                      |
| ---- | ------------------------------------------------------------ |
| `0`  | Success, or the user cancelled an interactive prompt         |
| `1`  | Unexpected internal error                                    |
| `2`  | Invalid usage (unknown flag, bad value, conflicting recipes) |
| `3`  | Validation, compatibility or project-check failure           |

Exit codes are part of the stability contract — see [stability.md](stability.md).
