# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

Lean multi-language project scaffolding and architecture guardrails for AI agents and developers — supporting Node.js, Go, Python, and Rust with zero background daemons.

Status: **`v1.0.0-beta.8`** · Node.js 22.12+ · Multi-ecosystem (Node, Go, Python, Rust)

> **Note**
> Pick a template, add only what you need, and get a standalone repository with dependencies, scripts, and clear agent guardrails — no extra workspace manifests and zero conflict with your existing AI tools.

## Highlights

- **Multi-ecosystem scaffolding**: Create single repos or `--stack` (`monorepo` / `polyrepo`) across Node.js, Go, Python, and Rust, and merge recipes later with `zealakit add`.
- **Agent workflow guardrails**: Built-in `grill-me` discovery, `system-design` blueprint approval, per-workspace `.agents/skills/*`, and `zealakit check` / `doctor` audits.
- **CLI & MCP ready**: Interactive or `--json` / `--dry-run` automation via the `zealakit` CLI or `zealakit mcp --root .`.

## Quick Install

```bash
npm install --global zealakit@beta
# or run on demand without installing globally
npx zealakit@beta create
```

## Guides, Templates & Specs

- [Prompt Templates](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) — Copy-pasteable prompts across SPAs, full-stack apps, monorepos, desktop, backend APIs, Python AI/data, and Rust CLIs.
- [User Guides](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) — CLI reference, templates & recipes, MCP server, programmatic API, and stability guarantees.
- [Specifications](https://github.com/zealakit/zealakit/blob/main/docs/specs/README.md) — BRD and technical specifications.

---

### 👉 [Read full documentation](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md)

---

## License

MIT. See [LICENSE](https://github.com/zealakit/zealakit/blob/main/LICENSE).
