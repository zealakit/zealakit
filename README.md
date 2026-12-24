# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

Lean multi-language project scaffolding and architecture guardrails for AI agents and developers — covering **Node.js, Go, Python, Rust, and Game (`godot`, `bloom`)** with zero background daemons.

Status: **`v1.0.0-beta.13`** · Node.js 22.12+ · **31 templates** · **96 recipes** · **5 ecosystems** (`node`, `go`, `python`, `rust`, `godot`)

> **Important** Zealakit is an assistive scaffolding and guardrail tool. AI-generated output depends on your model and reasoning effort — always review generated code, architecture, and dependencies before shipping, and confirm Zealakit's opinionated folder layout fits your team.

## Quick Install

```bash
npm install --global zealakit
# or run on demand without installing globally
npx zealakit create
```

## Quick Start

### With an AI Agent (Recommended)

Install the workspace skill (`zealakit skill install`) or connect MCP (`zealakit mcp --root .`), then describe what you want:

```text
Use zealakit to build a team issue tracker with user authentication,
project boards, and PostgreSQL persistence. Ask clarifying questions
first if anything is underspecified, present the system design table
for approval before scaffolding, and run static checks when done.
```

See [Prompt Templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) for copy-paste prompts across SPAs, full-stack monorepos, mobile, desktop, APIs, Python AI/data, and Rust services.

### With the CLI

```bash
# 1. Scaffold a Go Gin API with PostgreSQL (pgx), Auth, and Docker
zealakit create billing-api -t gin-api -w postgres,go-auth,docker-go -y

# 2. Preview and merge recipes later without overwriting custom code
cd billing-api
zealakit add redis --dry-run
zealakit add redis -y

# 3. Audit layout, skills, env hygiene, deps, and toolchains offline
zealakit check
zealakit deps check
zealakit doctor
```

Use the same flags across Node, Python, Rust, and Game (`-t vite-react`, `-t fastapi-api`, `-t axum-api`, `-t godot`, `-t bloom`). Run `zealakit --help` for analytic (`analyze`, `plan`, `review`, `workflow`) and on-demand satellite (`uxui`, `image`, `video`, `audio`, `3d`) commands.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Overview (EN)](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tổng quan (VI)](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) | Core workflow, configuration, exit codes, and FAQs |
| [CLI Reference (EN)](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [VI](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) | Every command, flag, config default, and exit code |
| [Templates & Recipes (EN)](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [VI](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) | Full catalog of 31 templates, 96 recipes, and stack examples |
| [Prompt Templates (EN)](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) · [VI](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md) | 11 copy-paste prompt patterns for AI coding agents |
| [User Guides Index](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) | MCP server, programmatic API, external recipes, release & stability |
| [Product Factory Specs](https://github.com/zealakit/zealakit/blob/main/docs/specs/README.md) | Current `v1.0.0` architecture (`product-factory/`) and historical `beta.6` specs |

## Key Guarantees

- **Zero lock-in:** Generated repos use standard tooling (`pnpm`, `go`, `uv`, `cargo`, `godot`) with no runtime dependency on Zealakit. Delete `zealakit.json` anytime.
- **No silent overwrites or installs:** `add --dry-run` previews diffs and preserves edited files; missing satellite packs ask before installing; `check` and `doctor` run offline with zero daemons.
- **Lean by default:** Small projects default to single apps or modular monoliths. Monorepos, polyrepos, and distributed protocols (`grpc`, `eventbus`, `graphql`, `realtime`) are opt-in.
- **Workspace-scoped agent rules:** Generates `.agents/skills/` (symlinked to `.cursor/`), `AGENTS.md`, and `CLAUDE.md` without modifying global editor configs.

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) ([NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)). Contributions require [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md) sign-off (`git commit -s`). Prior MIT releases remain MIT.
- **Templates (`templates/`) & recipes (`recipes/`):** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) — generated projects carry no Apache-2.0 `NOTICE` requirement.
- **No trademark grant:** Apache-2.0 Section 6 reserves the `zealakit` name and branding.
