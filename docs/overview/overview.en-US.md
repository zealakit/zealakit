# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Lean multi-language project scaffolding and architecture guardrails for AI agents and developers.**

Pick a template, add only what you need, and get a standalone repository with dependencies, scripts, and clear agent guardrails — **31 templates**, **96 recipes**, **5 ecosystems** (`node`, `go`, `python`, `rust`, `game` — `templates/game/`: `godot`, `bloom`), zero background daemons, and zero conflict with existing AI tools.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Important** Zealakit is an assistive scaffolding and guardrail tool. AI output varies by model and reasoning effort — always review generated code, architecture, and dependencies before shipping, and confirm Zealakit's opinionated folder layout fits your team.

---

## Install

```bash
npm install --global zealakit
```

Or run on demand without installing globally:

```bash
npx zealakit create
```

Requires **Node.js 22.12+**. The `zealakit` core is lean; optional `@zealakit/zlk-pack-*` satellites (`zlk-pack-coding`, `zlk-pack-uxui`, `zlk-pack-multimedia`, `zlk-pack-3d`) are `opt-in` and never auto-installed silently. See [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) for optional Go, Python, Rust, Godot 4, and Bloom toolchains.

---

## Quick start

### With your AI coding assistant

1. Install globally (`npm install --global zealakit`) or connect MCP (`zealakit mcp --root .`).
2. Describe your goal in plain language:

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

Copy-paste prompts live in [Prompt Templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md).

### With the CLI

```bash
zealakit create                                # interactive setup
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run          # preview recipes before applying
zealakit check                                 # verify layout, skills, i18n, and env rules
```

Start the app yourself inside `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Clarify (`grill-me`):** For underspecified requests, the agent asks 3–4 concise multiple-choice questions (default UI kit: **Zealakit Headless `@zealakit/*`**) instead of guessing.
2. **Approve blueprint (`system-design`):** Before writing files, the agent shows a compact **System Design & Tech Stack** summary and pauses once for approval.
3. **Scaffold cleanly:** Each repo gets its own `<project-name>/` directory (`pnpm`, active `.env`, key-only `.env.example`, wired i18n/layouts, `.agents/skills/*`). Unrelated repos in one chat stay `isolated`. For `scope: game`, `raw-assets/` stays separate, `Git LFS` is binary-only, and localization uses lowercase `BCP 47` (`en-us`, `vi-vn`) with namespaces `common`, `action`, `field`, `message`, `status`, `dialogue`.
4. **Verify statically:** The agent runs `zealakit check`, static checks (`oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, `build`), and hands off the start command to you.

---

## Commands

Full flags and examples live in [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) and [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md):

- **Scaffold:** `zealakit create [name]`, `zealakit add <recipes...>`, `zealakit recipe`
- **Audit & maintain:** `zealakit check`, `zealakit deps check|plan`, `zealakit outdated`, `zealakit doctor`
- **Analyze & orchestrate:** `zealakit analyze`, `zealakit plan`, `zealakit review`, `zealakit workflow`
- **Skills, tools & satellites:** `zealakit skill`, `zealakit tools`, `zealakit info`, `zealakit mcp`, `zealakit uxui`, `zealakit image|video|audio|3d`, `zealakit setup` (`/zlk-*` via plugins)

---

## Configuration

Generated projects record `kitVersion`, `template`, `recipes`, and `createdAt` in `zealakit.json` (linked to the local or `kitVersion`-pinned schema). Global/local CLI defaults (`pm`, `git`, `install`) load from `~/.config/zealakit/config.json`, `./zealakit.config.json`, or `--config <file>`. See [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md), [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md), and [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md).

---

## Exit codes

`0` = success / cancelled · `1` = internal error · `2` = invalid usage · `exit 3` = `fail-closed` validation, security, `Git LFS`, schema, or `zealakit check` failure. See [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) and [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md).

---

## Limitations & sizing guidance

- **Not a one-shot app builder:** Output quality depends on the business context you provide and the AI model/effort used.
- **State real domain & scale:** Specify actual workflows and expected load (prototype vs. multi-user production) to avoid over-engineering or under-sizing.

---

## FAQs

**Does Zealakit auto-install dependencies or auto-start apps?** Interactive mode asks before installing; `-y` and `--json` skip install unless `--install` is passed. Agents run static checks and hand off the run command. Zealakit also never silently installs satellites (`@zealakit/zlk-pack-*`) or plugins.

**Does Zealakit lock me in or overwrite editor rules?** No. Generated projects have zero runtime dependency on Zealakit, and Zealakit never edits `.claude/` or `.cursor/rules/`.

**Can I combine multiple linters, state libraries, or UI kits?** Exclusive categories pick one (`oxc`/`biome`/`eslint`, UI kits, state). Non-exclusive recipes (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) combine freely.

**Does Zealakit support monorepos and multi-language stacks?** Yes — use `--stack web=next,api=hono` (`monorepo` default with `pnpm` workspaces and opt-in `--turbo`, or `--mode polyrepo` for Node/Go/Python/Rust/Game sibling repos).

---

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) ([NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)); contributions require [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md) sign-off.
- **Starter templates (`templates/`) & recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) — no Apache-2.0 `NOTICE` obligation for generated projects.

Source: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
