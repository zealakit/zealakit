# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**面向 AI 编程助手与开发者的轻量级多语言脚手架与架构守护工具。**

选择一个模板，按需叠加模块，即可获得结构清晰、自带脚本与规范约束的独立仓库——无后台常驻进程、无额外工作区清单，也不干扰你现有的 AI 工具配置。

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **重要提示** Zealakit 是一款辅助性的脚手架与架构约束工具，AI 驱动的生成结果仍高度依赖底层模型能力与推理深度。在信任或发布生成的代码、架构决策及依赖前，人工审查与验证依然必不可少；团队在采用前也应评估 Zealakit 的目录结构与约定是否契合现有代码库和工程规范。

---

## Install

```bash
npm install --global zealakit@beta
```

也可以免全局安装按需运行：

```bash
npx zealakit@beta create
```

需要 **Node.js 22.12+**（Go、Python 与 Rust 工具链要求见 [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md)）。

---

## Quick start

### With your AI coding assistant

1. 全局安装（`npm install --global zealakit@beta`）或接入 MCP（`zealakit mcp --root .`）。
2. 用自然语言描述你的需求：

> _"使用 zealakit 创建一个任务管理 Web 应用，支持添加、编辑、筛选任务并在本地保存数据。"_

查看 [提示词模板](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.zh-CN.md)，获取适用于 SPA、全栈单体、Monorepo、桌面端（Tauri v2）、后端 API、Python AI/数据与 Rust CLI 的提示词模板。

### With the CLI

```bash
zealakit create                              # 交互式向导
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # 应用前预览变更
zealakit check                               # 校验目录结构、技能、i18n 与环境变量规范
```

脚手架完成后，进入 `<project-name>/` 自行启动应用：

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **需求澄清（`grill-me`）：** 当需求缺少平台、核心功能或存储细节时，AI 会先提出 3–4 个简短选择题（含 UI 组件库选择，默认 **Zealakit Headless `@zealakit/*`**），避免盲目猜测。
2. **方案确认（`system-design`）：** 生成文件前，AI 会输出简明的 **系统设计与技术栈** 汇总表并等待你一步确认。
3. **干净生成：** 项目始终生成在独立的 `<project-name>/` 目录中（使用 `pnpm`、可用的 `.env` 默认值、仅保留键名的 `.env.example`、已接线的多语言与布局壳，以及各工作区独立的 `.agents/skills/*`）。同一会话中的无关项目彼此完全隔离。
4. **静态验证：** 交付前，AI 会运行 `zealakit check`、审计 `.agents/skills/*` 并通过 `oxlint --deny-warnings`、`oxfmt --check`、`typecheck` 与 `build`——由你自行启动并体验运行中的应用。

---

## Commands

核心 CLI 入口（完整参数、多应用 `--stack`、Lighthouse `skill`/`tools` 命令与示例见 [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) 与 [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md)）：

- `zealakit create [name]` — 生成单仓库或 `--stack`（`monorepo` / `polyrepo`），支持 `--dry-run` 与 `--json`
- `zealakit add <recipes...>` — 安全地向现有项目增量添加功能模块
- `zealakit check` / `doctor` / `outdated` — 校验结构、技能、`.env`、依赖版本与本地工具链
- `zealakit skill` / `tools` / `info` — 管理渐进式技能、Lighthouse 外部工具与注册表元数据

---

## Configuration

每个生成的项目都会在 `zealakit.json` 中记录 `kitVersion`、`template`、`recipes` 与 `createdAt`（本地安装时 `$schema` 指向 `./node_modules/zealakit/schema/zealakit.schema.json`，否则回退到对应 `kitVersion` 链接）。默认配置（`pm`、`git`、`install`）按顺序读取 `~/.config/zealakit/config.json`、`./zealakit.config.json` 与 `--config <file>`——详见 [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md)、[MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) 与 [Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md)。

---

## Exit codes

`0` = 成功或用户取消 · `1` = 内部错误 · `2` = 参数或用法错误 · `3` = 校验或 `zealakit check` 未通过。详见 [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) 与 [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md)。

---

## Limitations & sizing guidance

- **并非“一键全自动生成完整应用”：** Zealakit 提供清晰的目录结构、初始接线与架构护栏，但最终生成质量高度依赖你提供的业务上下文；同时不同模型与推理深度（thinking effort）下的 AI 输出也可能存在波动或偏移。
- **请清晰描述真实业务与预期规模：** 请同时说明实际业务流程以及当前与未来的访问规模（如内部原型/小团队工具 vs. 高并发多用户系统）。准确的上下文既能避免**过度设计（over-engineering）**带来的额外复杂度与运维成本，也能防止**规模不足（under-sizing）**导致后期难以扩展。

---

## FAQs

**Zealakit 会自动安装依赖或启动运行应用吗？** 交互模式下会在安装前询问；使用 `-y` 或 `--json` 时默认跳过安装，除非显式传入 `--install`。AI 会完成静态、结构与构建检查，并给出准确启动命令（如 `pnpm dev`）由你自行运行。

**Zealakit 会绑定运行时依赖或覆盖我的编辑器规则吗？** 不会。生成的项目没有任何 Zealakit 运行时依赖，Zealakit 也不会篡改你的 `.claude/`、`.cursor/rules/` 等其他工具配置。

**可以同时选择多个代码检查器、状态库或 UI 库吗？** 互斥分类只能选一个（如 `oxc`/`biome`/`eslint`、UI 库、状态管理）。非互斥模块（`vitest`、`tanstack-query`、`storybook`、`docker`、`tauri-shell`、`lodash`、`zealakit-*`）可自由组合。

**是否支持 Monorepo 与多语言栈？** 支持——使用 `--stack web=next,api=hono`（默认 `monorepo` 采用 `pnpm` workspace，支持可选 `--turbo`；或使用 `--mode polyrepo` 生成独立的 Node/Go/Python/Rust 仓库）。

---

## License

- **核心 CLI、脚手架、schema 与 `skills/`：** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE)（见 [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)）— 支持商业与社区自由使用，适用第 5 条贡献条款、明示专利授权及诉讼终止条款、署名/修改说明要求以及商标不授权条款（`zealakit skill install` / `add` 会将 Apache-2.0 的 markdown 指南复制到 `.agents/skills/`）。提交贡献需签署 [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md)。
- **入门模板（`templates/`）与配方（`recipes/`）：** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE)（[`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE)、[`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)），确保生成的项目无需承担 Apache-2.0 `NOTICE` 义务。

源码：[github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [问题反馈](https://github.com/zealakit/zealakit/issues)
