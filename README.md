# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

Lean multi-language project scaffolding and architecture guardrails for AI agents and developers — supporting Node.js, Go, Python, Rust, and Game (`godot`, `bloom`) with zero background daemons.

Status: **`v1.0.0-beta.13`** · Node.js 22.12+ · Multi-ecosystem (Node, Go, Python, Rust, Godot)

> **Note** Pick a template, add only what you need, and get a standalone repository with dependencies, scripts, and clear agent guardrails — no extra workspace manifests and zero conflict with your existing AI tools.

> **Important** Zealakit is an assistive scaffolding and guardrail tool — AI-driven output still depends heavily on the underlying AI model and thinking effort. Human review and verification remain essential before trusting or shipping generated code, architecture decisions, or dependencies, and teams should evaluate whether Zealakit's opinionated folder structure and conventions fit their existing codebase and engineering standards before adopting it.

## Highlights

- **Multi-ecosystem scaffolding**: Create single repos or `--stack` (`monorepo` / `polyrepo`) across Node.js, Go, Python, Rust, and Game (`godot`, `bloom` — polyrepo only), and merge recipes later with `zealakit add`.
- **Agent workflow guardrails**: Built-in `grill-me` discovery, `system-design` blueprint approval, per-workspace `.agents/skills/*`, and `zealakit check` / `doctor` audits.
- **CLI & MCP ready**: Interactive or `--json` / `--dry-run` automation via the `zealakit` CLI or `zealakit mcp --root .`.

## Quick Install

```bash
npm install --global zealakit
# or run on demand without installing globally
npx zealakit create
```

## Usage Examples

### With an AI Agent (Recommended)

Attach the Zealakit skill (`zealakit skill install`) in Cursor, Claude Code, Codex, Zed, or Antigravity, or connect the workspace-confined MCP server (`zealakit mcp --root .`). Then give your agent a high-level product goal so it runs `grill-me` discovery, proposes a `system-design` blueprint for your approval, scaffolds the repository, and verifies structure statically:

```text
Use zealakit to build a team issue tracker with user authentication,
project boards, and PostgreSQL persistence. Ask clarifying questions
first if anything is underspecified, present the system design table
for approval before scaffolding, and run static checks when done.
```

See [Prompt Templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) for more copy-pasteable prompts across web apps, full-stack monorepos, mobile, desktop, backend APIs, Python AI/data, and Rust services.

### Manual CLI Workflow

Run deterministic, non-interactive commands directly with `-t` / `--template`, `-w` / `--with`, and `-y` / `--yes`:

```bash
# 1. Scaffold a Go Gin API with PostgreSQL (pgx), Auth, and Docker
zealakit create billing-api -t gin-api -w postgres,go-auth,docker-go -y

# 2. Preview and merge additional recipes later without overwriting custom code
cd billing-api
zealakit add redis --dry-run
zealakit add redis -y

# 3. Audit structure, agent skills, env hygiene, and local toolchains offline
zealakit check
zealakit doctor
```

The same workflow applies across Node, Python, and Rust templates (for example, `zealakit create web-app -t vite-react -w oxc,tailwindcss -y` or adding `--docker` to `zealakit create`).

## Guides, Templates & Specs

- [Prompt Templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) — Copy-pasteable prompts across SPAs, full-stack apps, monorepos, desktop, backend APIs, Python AI/data, and Rust CLIs.
- [User Guides](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) — CLI reference, templates & recipes, MCP server, programmatic API, and stability guarantees.
- [Specifications](https://github.com/zealakit/zealakit/blob/main/docs/specs/README.md) — BRD and technical specifications.

## FAQs

<details>
<summary><strong>Does Zealakit create vendor lock-in?</strong></summary>

No. Generated repositories are standalone projects built on standard ecosystem tooling (`pnpm`, `go`, `uv`, `cargo`) with zero runtime dependency on Zealakit. You can delete `zealakit.json` at any time without breaking builds, tests, or deployments.

</details>

<details>
<summary><strong>How does Zealakit integrate with AI coding agents?</strong></summary>

Each scaffold includes workspace-scoped `.agents/skills/` (symlinked to `.cursor/`), `AGENTS.md`, and `CLAUDE.md` without overwriting your global IDE or harness settings. For tool-driven workflows, run `zealakit mcp --root .` to expose a root-confined MCP server over stdio.

</details>

<details>
<summary><strong>Can I rely on AI-generated output without manual review, and does Zealakit fit every team?</strong></summary>

No. Zealakit is an assistive scaffolding and guardrail tool whose results vary with the underlying AI model and thinking effort. Human review and verification remain essential before shipping generated code, architecture decisions, or dependencies. Teams should also evaluate whether Zealakit's opinionated folder structure and conventions align with their existing codebase and engineering standards before adopting it.

</details>

<details>
<summary><strong>Can I add recipes after scaffolding a project?</strong></summary>

Yes. Run `zealakit add <recipe> --dry-run` to preview planned file and manifest changes, then apply them with `zealakit add <recipe>`. Existing user-edited files are preserved rather than silently overwritten.

</details>

<details>
<summary><strong>Does Zealakit force microservices or heavy architecture on small projects?</strong></summary>

No. Zealakit defaults to lean single apps or modular monoliths for small-to-medium systems. Multi-service `--stack` topologies and distributed protocol recipes (gRPC, event buses, GraphQL, WebSocket/SSE) are strictly opt-in.

</details>

<details>
<summary><strong>Do <code>zealakit check</code> and <code>zealakit doctor</code> require background daemons or internet access?</strong></summary>

No. Both `zealakit check` and `zealakit doctor` run locally and offline with zero background daemons, inspecting project layout, agent skills, environment hygiene, and installed toolchains on demand.

</details>

---

### 👉 [Read full documentation](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md)

---

## License

- **Core CLI, scaffolder, schemas & `skills/`:** [Apache License 2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) (see [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)).
- **Starter templates (`templates/`) & recipes (`recipes/`):** [MIT License](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) ([`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE), [`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)) so generated projects carry no Apache-2.0 `NOTICE` or modification-marking requirements.

Key terms for the Apache-2.0 core (applies from the next release onward; prior MIT releases remain MIT):

- **Open Use & Contributions:** Free for commercial use, modification, distribution, and community contributions; inbound contributions are governed by Apache-2.0 Section 5 and require [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md) sign-off (`git commit -s`).
- **Patent Grant:** Explicit patent license grant with automatic termination if you initiate patent litigation claiming this work infringes a patent (Apache-2.0 Section 3).
- **Attribution & Modification Notice:** Redistributed copies or derivative works of the core must retain copyright headers, include a copy of `LICENSE` and the `NOTICE` file pointing back to `https://github.com/zealakit/zealakit`, and clearly mark modified files (Apache-2.0 Section 4).
- **Bundled Agent Skills (`skills/`):** Running `zealakit skill install` or `zealakit skill add` copies Apache-2.0-licensed markdown guidance from `skills/` into `.agents/skills/`.
- **Trademark Protection:** Does not grant permission to use `zealakit` / `Zealakit` trademarks, logos, or branding to imply official endorsement (Apache-2.0 Section 6).
