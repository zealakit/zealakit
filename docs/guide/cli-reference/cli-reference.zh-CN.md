# Zealakit CLI 参考

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

`zealakit`（`v1.0.0-beta.13`）的完整命令参考、配置规则和退出码。

## 要求

- CLI 需要 **Node.js 22.12+**（`nuxt` template 需要 Node.js 22.22+）。
- **可选的生态工具链：** Go 1.22+ · Python 3.11+ 与 [uv](https://docs.astral.sh/uv/) · Rust（`rustup`/`cargo`）· Godot 4.x（`godot`）· 用于原生 `bloom` 构建的 Perry / Rust。

## 命令地图

| 分组                        | 命令                                         |
| ---------------------------- | ------------------------------------------------ |
| 脚手架                  | `create`, `add`, `recipe`                        |
| 审计与维护          | `check`, `deps`, `outdated`, `doctor`            |
| 分析与 workflow          | `analyze`, `plan`, `review`, `workflow`          |
| Satellite 与 setup           | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills、tools 与集成 | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## 脚手架

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| 选项 | 说明 |
| --- | --- |
| `-t, --template <id>` | 基础 template id（默认：`vite-react`） |
| `-w, --with <recipes>` | 逗号分隔的 recipe ID（例如 `oxc,zustand`） |
| `--ui <recipe>` | UI 库 recipe id（或 `none`；例如 `react-native-reusables` 包含 `nativewind`） |
| `--styling <recipe>` | 样式 recipe id（或 `none`） |
| `-y, --yes` | 非交互；拒绝非空目标（需要项目名） |
| `--force` | 覆盖非空目标目录 |
| `--pm <manager>` | `npm`、`pnpm`、`yarn` 或 `bun`（monorepo 默认 `pnpm`） |
| `--install` / `--no-install` | 运行依赖安装（`go mod tidy` / `uv sync`）；使用 `-y` 时关闭，除非传入 `--install` |
| `--git` / `--no-git` | 运行 `git init` 和首次提交；使用 `-y` 时关闭，除非传入 `--git` |
| `--no-manifest` | 跳过写入 `zealakit.json` |
| `--config <file>` | 从指定 JSON 文件加载 `defaults` |
| `--stack <members>` | 多应用拓扑（例如 `web=next,api=hono`） |
| `--mode <mode>` | `monorepo`（默认，Node workspace）或 `polyrepo`（跨生态的同级仓库） |
| `--turbo` | 为 monorepo opt-in 启用 Turborepo（`turbo.json`） |
| `--in-place` / `--here` | 在当前目录而不是 `<project-name>/` 中 scaffold |
| `--trust-external` | 允许以非交互方式获取外部 path/`github:` recipe |
| `--dry-run` | 预览且不写入（`0` 就绪，`3` 被阻塞） |
| `--json` | 在 stdout 输出一个 JSON envelope，stderr 为空（需要 `-y`、`-w`、`--ui`、`--styling`、`--dry-run` 或 `--stack`） |
| `-h, --help` / `-V, --version` | 显示帮助或版本 |

**行为：** 名称遵循 npm 规则（小写，无空格）。冲突或无效的 recipe 会在任何写入之前失败。输出先暂存在临时目录，经过校验，然后原子提交。

### `zealakit add <recipes...> [options]`

向已有项目添加 recipe（需要 `zealakit.json`）：

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

已编辑的文件绝不会被静默覆盖 — 冲突会报告需要手动应用的补丁（或传入 `--overwrite-files`）。没有 `--force` 时拒绝脏的 git 树。标志：`--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

### `zealakit recipe`

编写并校验纯数据的外部 recipe（没有可执行代码）。见[外部 recipe](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md)。

`zealakit recipe resolve <intent> --json` 在已有项目中为某个 intent 选择兼容的 recipe。`fetch-client` 可以 resolve 为 `axios`。`relational-storage` 只能在兼容的 template 上 resolve 为 `drizzle-orm`。应用之前用 `zealakit add <recipe> --dry-run` 预览。[功能走查](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.zh-CN.md)展示已核对的 Contact Desk 命令。

---

## 审计与维护

### `zealakit check [dir]`

离线合规审计，覆盖结构、`zealakit.json`、依赖、`.env` / 仅含键的 `.env.example`、本地化命名空间/LFS（用于 `scope: game`）以及智能体 skill：

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

还会检查 stack workspace 成员（或 `--app <name>`）。合规时以 `0` 退出，出错或缺少 `zealakit.json` 时以 `3` 退出。

### `zealakit deps`

只读、opt-in 的依赖审计，以及跨 Node、Go、Python 和 Rust 的分阶段升级规划：

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

绝不编辑 manifest/lockfile，也不运行安装；通过 `preInstallGate` 路由 lifecycle script 和外部元数据，并在任何升级命令之前要求用户明确确认。

### `zealakit outdated` & `zealakit doctor`

- **`zealakit outdated`**：把声明的范围与已安装 kit 对照，不编辑文件（`--cwd`、`--json`）。
- **`zealakit doctor`**：探测 Node/Go/Python（`uv`）工具链；在生成的项目内，附上合规 `diagnostics[]`、`.env` 检查、`.cursor -> .agents` 以及已安装依赖。失败时以 `3` 退出。

---

## 分析与 Workflow

零 LLM、离线命令，输出确定性的 `--json` 或 `--prompt` packet（`--cwd`、`--domain software|game`、`--last-errors <file>`、`--force-zealakit`、`--host-capabilities <list>`、`--config <file>`）。

### `zealakit analyze`

统一的发现和业务分析 packet：

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` 在 `docs/product/` 下创建缺失的起始 artifact，不覆盖已有文件。

### `zealakit plan`

分阶段的 Product Factory 计划 packet（与 `create --dry-run` 分开）：

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` 搭建主文件 `docs/product/plan.md` 以及 `docs/product/plans/01-foundation.md`。

### `zealakit review`

离线隔离审阅，结合安全检查、manifest/license 检查、文档/漂移检查、`zealakit check` 和 git 状态（`review-report.md`）：

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

遇到 `P0`/安全阻塞时以 fail-closed 方式退出 `3`。包含根据宿主 RAM/CPU 计算的 `resourceBudget`。

Artifact 命令与审阅报告是分开的。用 `zealakit review --init-artifacts F-EXPORT --dry-run` 预览，用不带 `--dry-run` 的同一命令写入 inventory，然后运行 `zealakit review --check-artifacts --feature F-EXPORT`。用 `zealakit review --record-artifact <id>` 接受一个通过的 artifact。截图和视频还需要人给出 `--approve-creative`。见[检查交付物](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.zh-CN.md)。

### `zealakit workflow [spec...]`

轻量编排器，把软件分支和媒体/3D 分支委托给 `/zlk-*`，共用一个 `analyze` 根，默认不创建文件夹（从不创建 `.zlak-flow/`），未列出的步骤使用 `none`，并回退到 `default model`：

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

行内简写可互换接受 `-`、`,`、`;`、`|`、`->` 和换行。主要标志：

| 选项 | 说明 |
| --- | --- |
| `--spec <text>` | 行内步骤/模型简写或提示 |
| `--branch <mode>` | `software`（默认）、`media` 或 `both` |
| `--steps <list>` | 逗号分隔的活动步骤（`analyze,design,plan,coding,media,review,commit`）、`all` 或 `none` |
| `--coder <profile>` / `--model <id>` | workflow 级 coder 或 model 覆盖 |
| `--step-models <map>` | 按步骤覆盖模型（`step=model,step2=model2`） |
| `--review-deep` | 把审阅委托给 `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | 循环上限（上限：`5`）和当前迭代（`>= 1`） |
| `--max-agents <n>` / `--task-weight <tier>` | 子智能体上限和权重档（`light`、`standard`、`heavy`） |
| `--gate <off\|per-step>` / `--approve-each-step` | 默认 `off`（不停止）；`per-step` 在每个活动步骤之后暂停 |
| `--approve <gate>` | 批准 `commit`、`media-export` 或 `step:<step>`（可重复） |
| `--external-export` / `--user-prompt <text>` | 要求导出批准 / 检测按步骤的提示意图 |
| `--dry-run` / `--json` / `--prompt` | 预览且不改动，或输出结构化 packet |
| `--summary` / `--feature <id>` | 紧凑的功能交接；两个标志必须一起使用。没有 `--summary` 的 `--json` 以 `2` 退出 |

---

## Satellite 与 Setup

按需调用的 satellite pack 在未安装时打印 3 选 1 的确认提示（退出 `3`）— 从不自动安装：

- **`zealakit uxui`** — 纯文本 UX/UI 规格（`@zealakit/zlk-pack-uxui`）
- **`zealakit image` / `video` / `audio`** — 离线规格、分镜、cue sheet 与 QA（`@zealakit/zlk-pack-multimedia`）
- **`zealakit 3d`** — 3D 场景层级、PBR/LOD 预算与审计（`@zealakit/zlk-pack-3d`）
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — 显示已安装的 pack，然后添加缺失的 pack，并移除不再被选中的 pack。`--all` 保留每一个 pack。`--packs` 保留逗号分隔的列表。`--packs none` 移除每一个由 setup 安装的 pack。`--dry-run` 打印添加和移除计划，不改动任何内容。

---

## Skills、Tools、MCP 与 Info

### `zealakit skill`

把捆绑的 router skill 安装到 `.agents/skills/zealakit/`（符号链接到 `.cursor -> .agents`），并管理 8 个 opt-in 渐进 skill（`analyze`、`design-patterns`、`grill-me`、`plan`、`review`、`system-design`、`terse-chat`、`workflow`）：

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

安装捆绑的宿主 plugin。`zealakit plugin install` 安装每一个检测到的宿主。宿主名称会安装 `claude`、`codex`、`dsh`、`antigravity` 或 `grok` 中的一个。再次运行同一命令以刷新已安装的 plugin。`--force` 重新安装已经存在的宿主 plugin。

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools`（Lighthouse Catalog）

对精选外部工具（`graphify`、`archify`、`dify`、`sculta`）做 opt-in、只读发现。当已有对等工具/skill 处于活动状态时，跳过主动查找，除非被请求，或正在运行安装前安全关口：

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` 查找已有的 3D plugin、skill 或工具。如果存在，就使用它。如果都不存在，建议 Sculta。Zealakit 不安装 Sculta。

### `zealakit mcp` & `zealakit info`

- **`zealakit mcp --root <dir>`**：运行限制在 root 内的 stdio MCP 服务器（`--read-only`、`--allow-network`、`--allow-destructive`）。见 [MCP 服务器](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md)。
- **`zealakit info --json`**：输出 template、recipe、生态、类别和兼容规则（`schemaVersion: 5`）。过滤器（`--ecosystem`、`--scope`、`--template`、`--recipe`、`--ui-framework`、`--category`）按 AND 语义组合。传入 `--protocol --json` 以查看 Satellite Protocol v1 状态。

---

## 配置（`zealakit.json` 与默认值）

生成的项目在 `zealakit.json` 中记录 `kitVersion`、`template`、`recipes`、`requestedRecipes` 和 `createdAt`（`--no-manifest` 会跳过它）。CLI 默认值从 `~/.config/zealakit/config.json`（`$ZEALAKIT_CONFIG_DIR`）、`./zealakit.config.json` 或 `--config <file>` 加载：

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## 退出码

| 代码 | 含义                                                      |
| ---- | ------------------------------------------------------------ |
| `0`  | 成功，或交互提示被取消                     |
| `1`  | 意外的内部错误                                    |
| `2`  | 无效用法（未知标志、错误值、冲突的 recipe） |
| `3`  | 校验、兼容性、安全关口或 `check` 失败 |

退出码是稳定性契约的一部分 — 见[稳定性契约](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md)。
