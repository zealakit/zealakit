# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Lean multi-language project scaffolding and architecture guardrails for AI agents and developers.**

Pick a template, add only what you need, and get a standalone repository with dependencies, scripts, and clear agent guardrails — no background daemons, no extra workspace manifests, and zero conflict with your existing AI tools.

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **Important** Zealakit is an assistive scaffolding and guardrail tool — AI-driven results still depend heavily on the underlying AI model and thinking effort. Human review and verification remain essential before trusting or shipping generated code, architecture decisions, or dependencies, and teams should evaluate whether Zealakit's opinionated folder structure and conventions fit their existing codebase and engineering standards before adopting it.

---

## Install

```bash
npm install --global zealakit
```

Or run on demand without installing globally:

```bash
npx zealakit create
```

Requires **Node.js 22.12+** (see [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) for Go, Python, Rust, Godot 4, and Bloom toolchains).

---

## Quick start

### With your AI coding assistant

1. Install globally (`npm install --global zealakit`) or connect MCP (`zealakit mcp --root .`).
2. Describe what you want in plain language:

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

See [Prompt Templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) for copy-pasteable prompts across SPAs, full-stack apps, monorepos, desktop (Tauri v2), backend APIs, Python AI/data, and Rust CLIs.

### With the CLI

```bash
zealakit create                              # interactive setup
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # preview recipes before applying
zealakit check                               # verify layout, skills, i18n, and env rules
```

After scaffolding, start your app yourself inside `<project-name>/`:

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **Clarify (`grill-me`):** When a prompt is underspecified, the agent asks 3–4 short multiple-choice questions (including UI kit selection, defaulting to **Zealakit Headless `@zealakit/*`**) instead of guessing silently.
2. **Blueprint approval (`system-design`):** Before creating files, the agent presents a compact **System Design & Tech Stack** summary table and waits for your one-step approval.
3. **Scaffold cleanly:** Projects are created in their own dedicated `<project-name>/` directory (with `pnpm`, active `.env` defaults, key-only `.env.example`, wired i18n/layouts, and per-workspace `.agents/skills/*`). Unrelated projects in the same chat stay isolated.
4. **Verify statically:** Before finishing, the agent runs `zealakit check`, audits `.agents/skills/*`, and runs `oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, and `build` — leaving starting and testing the live app to you.

---

## Commands

Core CLI entrypoints (full flags, stacks, Lighthouse `skill`/`tools` commands, and examples live in [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) and [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md)):

- `zealakit create [name]` — scaffold single repos or `--stack` (`monorepo` / `polyrepo`), with `--dry-run` and `--json`
- `zealakit add <recipes...>` — safely merge new recipes into an existing project
- `zealakit check` / `doctor` / `outdated` — audit structure, skills, `.env`, dependencies, and toolchains
- `zealakit skill` / `tools` / `info` — manage bundled/progressive skills, Lighthouse external tools, and registry metadata

---

## Configuration

Every generated project records `kitVersion`, `template`, `recipes`, and `createdAt` in `zealakit.json` (with `$schema` pointing to `./node_modules/zealakit/schema/zealakit.schema.json` when installed locally, or the `kitVersion`-pinned URL). Global/local CLI defaults (`pm`, `git`, `install`) load from `~/.config/zealakit/config.json`, `./zealakit.config.json`, or `--config <file>` — see [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) and [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) / [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md).

---

## Exit codes

`0` = success / cancelled prompt · `1` = internal error · `2` = invalid usage · `3` = validation or `zealakit check` failure. See [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) and [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md).

---

## Limitations & sizing guidance

- **Not a one-shot autonomous app builder:** Zealakit provides clean structure, starter wiring, and guardrails, but output quality depends heavily on the business context you supply—and AI agent responses can vary or drift depending on the model and thinking/reasoning effort used.
- **Describe your real domain and scale:** Share your actual business workflows along with current and anticipated future scale (prototype/internal tool vs. high-concurrency multi-user system). Clear context prevents both **over-engineering** (paying extra complexity and infra cost you do not need) and **under-sizing** (shipping a shortcut that cannot scale cleanly later).

---

## FAQs

**Does Zealakit install dependencies or auto-start the app?** In interactive mode it asks before installing; with `-y` or `--json` it skips install unless `--install` is passed. Agents run static/structure/build checks and hand off the exact run command (`pnpm dev`, etc.) so you start the app yourself.

**Does Zealakit lock me into its runtime or overwrite my editor rules?** No. Generated projects have zero runtime dependency on Zealakit, and Zealakit never hijacks `.claude/`, `.cursor/rules/`, or other agent harness configs.

**Can I pick multiple linters, state libraries, or UI kits?** Exclusive categories allow one choice (`oxc`, `biome`, `eslint`; UI kits; state libraries). Non-exclusive recipes (`vitest`, `tanstack-query`, `storybook`, `docker`, `tauri-shell`, `lodash`, `zealakit-*`) combine freely.

**Does Zealakit support monorepos and multi-language stacks?** Yes — use `--stack web=next,api=hono` (`monorepo` default using `pnpm` workspaces, with opt-in `--turbo`, or `--mode polyrepo` for Node/Go/Python/Rust/Game sibling repos).

---

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (see [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)) — open commercial/community use with Section 5 inbound contributions, explicit patent grant & retaliation termination, attribution/modification notice, and trademark non-grant (`zealakit skill install` / `add` copies Apache-2.0 markdown into `.agents/skills/`). Contributions require [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md) sign-off.
- **Starter templates (`templates/`) & recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) so generated projects carry no Apache-2.0 `NOTICE` obligations.

Source: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
