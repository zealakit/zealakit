---
name: zealakit
description: >-
  Scaffold, extend, and verify Node/Go/Python projects with Zealakit using
  deterministic dry-run planning, gated execution, and structure compliance
  checks. Use when creating a project, adding recipes, or fixing zealakit.json
  / agent-skill / layout drift via MCP or CLI `--json`.
---

# Zealakit Agent Workflow

Follow this exact loop. Never guess template/recipe IDs or write without a plan.

## 0. Mandatory Pre-Flight Version Check & Upgrade

Before invoking any `zealakit` command (`create`, `add`, `check`, `doctor`, `outdated`, `info`), verify once per session that the installed `zealakit` CLI is up to date:

1. **Check Installed vs. Latest Version**:
   - Check the installed version with `zealakit --version` (or `./node_modules/.bin/zealakit --version` if installed locally; for ephemeral `npx` / `pnpm dlx` usage, prefer invoking `zealakit@<tag>` directly).
   - Compare against the npm registry using the project's package manager or global install tool: run `npm view zealakit dist-tags --json` (or `pnpm view zealakit dist-tags --json`) and match the release channel to the installed version (`beta` for `-beta.*`, `next` for other prereleases, or `latest` for stable—upgrading to `latest` if a stable release supersedes an installed prerelease within the same major). Fall back to `npm view zealakit version` / `pnpm view zealakit version` when querying `latest`.
   - If the registry check fails or times out (offline environment), log a brief warning and proceed with the currently installed version.
2. **Upgrade Policy**:
   - **Up to date**: Proceed immediately to Step 1.
   - **Newer patch / minor / pre-release within the same major** (e.g., `1.0.0-beta.5` -> `1.0.0-beta.6`, `1.0.0-beta.6` -> `1.0.0`, or `1.0.0` -> `1.1.0`): Upgrade automatically using the matching install method (`pnpm add -g zealakit@<tag>`, `npm i -g zealakit@<tag>`, updating local `devDependencies`, or running `npx -y zealakit@<tag>` / `pnpm dlx zealakit@<tag>` when invoked ephemerally), then verify with `zealakit --version`.
   - **Post-upgrade skill refresh**: After upgrading `zealakit`, if `.agents/skills/zealakit/` is already installed in the target workspace, refresh it via `zealakit skill install --force`.
   - **Newer major version** (e.g., `1.x` -> `2.x`): Do NOT upgrade blindly—inform the user of the major version jump and potential breaking changes, and ask for confirmation before upgrading.
3. **Once per Session**: Run this check once at the start of a task/session rather than repeating it on every subsequent `zealakit` call in the same turn. (If using `zealakit mcp` and upgrading mid-session, note that the host must restart the MCP server to pick up the new version.)

## 1. Clarify & Inspect

- **Clarify first ("grill-me" style):** When the user describes what they want in plain language (without specifying template/recipe IDs or CLI flags), analyze their requirements and ask brief, focused clarifying questions for anything ambiguous or missing (e.g., web app vs. API vs. multi-app stack, preferred framework/language, auth/database needs, UI kit/styling preference, or monorepo vs. polyrepo) before choosing a stack. Never expect the user to know Zealakit CLI flags or recipe IDs—translate their answers behind the scenes.
- Existing project: read `zealakit.json` first; inspect drift with MCP `check` / `outdated` or `zealakit check --json`.
- New project: call MCP `list_templates` and `list_recipes` (or `zealakit info --json`) to discover valid IDs, `supportedScopes`, `uiFrameworks`, `conflicts`, and `dependsOn`.
- **Optional `@zealakit/*` ecosystem (`category: "zealakit"`):** All `zealakit-*` recipes are strictly opt-in (`default: false`).
  - **Tier 1 (`promptGroup: "zealakit-headless"`, `headless: true`):** Pre-packaged **`zealakit-headless-kit`** (`Zealakit Headless (beta)` — unofficial beta release, subject to refinement; `unofficial beta · primitives · icons: lucide`, bundling `@zealakit/ui-engine`, framework-specific Lucide icons, and all 8 general client headless UI primitives: `overlay`, `notice`, `omniselect`, `disclosure`, `treeview`, `pattern-input`, `chrono`, `datagrid`), offered inside `Select UI kit:` with `No UI kit` as the default. Selecting a `headless: true` UI kit reveals a conditional `Select CSS / styling:` prompt (`tailwindcss`, `unocss`, `sass`, or `No CSS library` default).
  - **Tier 2 (agent/CLI `-w` / `add`):** All 13 individual recipes remain available for granular opt-in—the 8 individual headless primitives + `zealakit-ui-engine` when only specific primitives are needed, plus specialized feature & dev-tool recipes (`zealakit-quill`, `zealakit-pdf`, `zealakit-media`, and `zealakit-css-doctor` which is also offered in the optional `Dev Tools` multiselect alongside `storybook` with empty default `[]`)—surfaced via `zealakit info --json --category zealakit` / MCP `list_recipes`. Consider them only when project requirements genuinely match, and never add any `zealakit-*` recipe without explicit user confirmation.

## 2. Plan (Mandatory Dry-Run)

- New project: call MCP `plan` or `zealakit create <name> -t <template> -w <recipes> --dry-run --json`.
- Multi-app stack: call MCP `plan_stack` or `zealakit create <name> --stack <members> [--mode monorepo|polyrepo] -w <member:recipe> --dry-run --json`.
  - `monorepo` (default): single Node workspace (`apps/*`, `packages/contracts`, `zealakit.json` `schemaVersion: 2`).
  - `polyrepo`: independent sibling repositories (`<name>-<member>/`, supports mixing `node`, `go`, `python`, independent git repos, `contracts/` OpenAPI/JSON Schema boundary).
- Existing project: call MCP `add` (default `dryRun: true`) or `zealakit add <recipes> --dry-run --json`.
- Inspect `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`kind: "conflict"`).

## 3. Gate & Execute

- If `blockers.length > 0`, resolve configuration issues and re-plan; never force execution.
- Only execute (`create` / `create_stack` with `confirm: true`, or `add` with `dryRun: false`) after user confirmation of the plan.
- Never pass `--trust-external` without explicit user approval for the exact external source/ref, and never pass `--overwrite-files` / `overwriteFiles: true` without user review of conflict diffs.

## 4. Verify

- Run MCP `check` (`strict: true` in CI) or `zealakit check --json` after every `create`, `create_stack` (at monorepo root or inside each polyrepo sibling), or `add`.

## 5. Targeted Remediation

- If `summary.autoFixable > 0`, run `zealakit check --fix --json` (or MCP `check` with `fix: true`; pass `--force` / `force: true` only with user confirmation if git has uncommitted changes).
- For non-autoFixable diagnostics, apply the targeted edit from `fixHint` at `path`, then re-run `check --json`.

## 6. Stop Conditions

Stop immediately and report to the user when:

- A newer **major** version of `zealakit` is available and requires user confirmation before upgrading.
- Any `blockers` remain unresolved.
- Two remediation iterations fail to clear `summary.errors`.
- `zealakit add` reports a dirty git tree or user-edited `conflict` files.
- An external recipe requires uncached network trust (`--trust-external`).

See [reference.md](reference.md) for full CLI `--json` flags, MCP tools, exit codes, and compliance codes.
