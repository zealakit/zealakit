# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

`zealakit` 的完整命令参考、配置规则与退出码说明。

## Requirements

- **Node.js 22.12+** 用于运行 CLI（`nuxt` 模板需要 Node.js 22.22+）。
- **Go 1.22+** 用于 Go 模板（其他生态可选）。
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** 用于 Python 模板（其他生态可选）。
- **Rust (`rustup` / `cargo`)** 用于 Rust 模板和 `tauri-shell`（其他生态可选）。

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

| 选项 | 说明 |
| --- | --- |
| `-t, --template <id>` | 自行选择基础模板（默认：`vite-react`） |
| `-w, --with <recipes>` | 逗号分隔的 recipe ID（例如 `oxc,zustand`） |
| `--ui <recipe>` | UI 库 recipe ID（或 `none`；例如 `react-native-reusables` 会自动包含 `nativewind`） |
| `--styling <recipe>` | 样式系统 recipe ID（或 `none`；例如 `nativewind`） |
| `-y, --yes` | 非交互模式；拒绝非空目标目录（需要提供项目名称） |
| `--force` | 不经询问直接覆盖非空目标目录 |
| `--pm <manager>` | 用于安装和后续步骤的 `npm`、`pnpm`、`yarn` 或 `bun`（默认：自动检测；monorepo 默认为 `pnpm`） |
| `--install` / `--no-install` | 生成后安装依赖（`go mod tidy` / `uv sync`）。交互模式下会询问；使用 `-y` 时默认关闭 |
| `--git` / `--no-git` | 执行 `git init` 并创建初始提交。交互模式下会询问；使用 `-y` 时默认关闭 |
| `--no-manifest` | 不向项目中写入 `zealakit.json` |
| `--config <file>` | 从指定的 JSON 配置文件加载 `defaults` |
| `--stack <members>` | 多应用拓扑（例如 `web=next,api=hono`） |
| `--mode <mode>` | 用于 `--stack` 的多应用拓扑：`monorepo`（默认，Node workspace）或 `polyrepo`（跨生态同级仓库） |
| `--turbo` | 为 monorepo 脚手架启用 Turborepo（`turbo.json`） |
| `--in-place` / `--here` | 在当前目录直接生成脚手架，而不是创建 `<project-name>/` |
| `--trust-external` | 以非交互方式信任并获取外部路径/`github:` recipe |
| `--json` | 仅限非交互模式（需要 `-y`、`-w`、`--dry-run` 或 `--stack`）：在 stdout 输出单个 JSON 结果或 `{ ok: false, error }` 信封，stderr 为空 |
| `--dry-run` | 预览执行计划而不写入任何文件 |
| `-h, --help` | 显示帮助 |
| `-V, --version` | 显示版本 |

### Rules

- 项目名称遵循 npm 命名规范（小写、无空格），且不能使用 Windows 或生态保留的模块名称。
- 已存在的非空目录在覆盖前会询问；使用 `-y` 时除非指定 `--force`，否则会被拒绝。
- 无效或存在冲突的 recipe 会在写入任何文件**之前**被拒绝。
- 生成过程会先在临时目录中暂存、验证结果，然后再提交——失败的运行不会留下写到一半的新项目。
- `--dry-run` 使用与实际运行相同的解析和验证逻辑，打印预览并在就绪时退出 `0`，受阻时退出 `3`。

---

## `zealakit check`

针对 `zealakit.json` 验证结构、manifest、依赖、`.env` / 仅含键名的 `.env.example`、i18n、布局外壳以及 AI agent skill/文档合规性（默认离线运行）：

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

合规时退出 `0`，存在合规错误或缺少 `zealakit.json` 时退出 `3`。同时会检查每个 stack workspace 成员或 `--app <name>`。

---

## `zealakit skill`

将 Zealakit 内置的 agent skill（`skills/zealakit/SKILL.md` 和 `reference.md`）安装到 `.agents/skills/zealakit/`（以及 `.cursor -> .agents` 符号链接），并管理渐进式 skill（`grill-me`、`design-patterns`、`system-design`）：

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

浏览精选的外部开发者工具（`open-code-review`、`graphify`、`token-economizer`、`ponytail`、`claude-bughunter`、`dify`）。工具发现严格保持 **按需且只读**（绝不会自动安装到宿主 harness 配置中）：若当前会话已有同类插件、skill 或 CLI，则跳过主动查询，除非用户明确要求或正在执行安装前检查。`guide` 会离线运行 **安装前安全与提示注入闸门** 并标注不可信数据边界，`upgrade` 则通过本地 TTL 缓存（`3`/`7`/`30` 天，默认 `7`）与离线回退机制跟踪上游发布：

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

向现有项目中添加 recipe（需要 `zealakit.json`）：

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` 会分别生成包含和不包含新 recipe 的结果，并仅应用差异部分。您已编辑的文件绝不会被静默覆盖：冲突会连同补丁一并列出以便手动应用（或传入 `--overwrite-files`）。除非传入 `--force`，否则拒绝在脏 git 工作区中执行。选项：`--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**：将已声明的依赖范围与当前 kit 进行比较（`package | project | kit | source | status`，或 `--json`），且不修改文件。
- **`zealakit doctor`**：检查 Node/Go/Python（`uv`）工具链；在已生成的项目内部，会附带合规性 `diagnostics[]`、`.env` 与 `.env.example` 对比、`.cursor -> .agents` 以及已安装依赖状态。失败时退出 `3`。
- **`zealakit info --json`**：打印模板、recipe、生态、分类及兼容性规则（`schemaVersion: 5`）。过滤条件（`--ecosystem`、`--scope`、`--template`、`--recipe`、`--ui-framework`、`--category`）按 AND 语义组合。
- **`zealakit mcp --root <dir>`**：启动限定在 `--root` 内的 stdio MCP 服务器（支持 `--read-only`、`--allow-network`、`--allow-destructive`）— 参阅 [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md)。

---

## Configuration (`zealakit.json` & Defaults)

每个生成的项目都会在 `zealakit.json` 中记录 `kitVersion`、`template`、`recipes`、`requestedRecipes` 和 `createdAt`。当本地存在 `./node_modules/zealakit/schema/zealakit.schema.json` 时，`$schema` 指向该路径，否则回退到按 `kitVersion` 固定的 schema URL。可通过 `--no-manifest` 禁用。

默认配置从 `~/.config/zealakit/config.json`（`$ZEALAKIT_CONFIG_DIR`）、`./zealakit.config.json` 和 `--config <file>` 加载：

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| 退出码 | 含义                                        |
| ------ | ------------------------------------------- |
| `0`    | 成功，或用户取消了交互式提示                |
| `1`    | 意外的内部错误                              |
| `2`    | 无效用法（未知参数、错误的值、recipe 冲突） |
| `3`    | 验证、兼容性或项目检查失败                  |

退出码属于稳定性契约的一部分 — 请参阅 [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md)。
