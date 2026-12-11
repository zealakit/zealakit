# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

无需调用 CLI，即可直接从 TypeScript 使用 Zealakit。该 API 是对 CLI 所使用的同一套注册表、元数据查询层、脚手架流水线和结构合规检查器的轻量级外观封装。

**分发方式：**npm 包 `zealakit` 在 CLI 之外还以 `zealakit/api` 子路径（ESM，内置类型声明）提供该 API。在本仓库内部，相同的代码位于 `@zealakit/core` 以及 `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`。

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- 不涉及终端、TTY、`@clack/prompts` 或 `process.exit`。

## Register ecosystems

注册过程显式且安全；`createZealakit` 绝不会动态导入生态包。仅传入您需要的生态即可。

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

全部三个生态：

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- 重复或未知的生态 ID 会在任何注册副作用发生之前抛出异常。
- 每次调用 `createZealakit()` 都会创建一个隔离的 `Registry` 实例（通过 `AsyncLocalStorage` 限定作用域），因此具有不同生态的多个实例之间绝不会相互泄漏状态。

## Metadata

所有结果均为具有确定性排序的独立快照。

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();
```

## Scaffold plan (read-only)

```ts
const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

if (plan.blockers.length > 0) {
  // report plan.blockers / plan.checks / plan.packages
}
```

规划阶段绝不会写入文件或创建目录。

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- 运行与 CLI 相同的暂存 → 验证 → 原子提交流水线，包括 manifest 合并、`.cursor → .agents` 以及生成输出验证。
- 在写入前拒绝无效配置和非空目标目录（非交互式 `yes` 语义）。
- 结果中的 `recipeIds` 与规划解析后的 recipe 集合一致。

### Multi-app stacks (`monorepo` and `polyrepo`)

```ts
const stackPlan = zealakit.scaffold.planStack(
  {
    projectName: "shop",
    mode: "polyrepo", // or "monorepo" (default)
    members: [
      { name: "web", templateId: "next", recipeIds: ["oxc"] },
      { name: "api", templateId: "gin-api", recipeIds: [] },
    ],
  },
  { cwd: "/tmp/work" },
);

if (stackPlan.blockers.length === 0) {
  const stackResult = await zealakit.scaffold.createStack(
    {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "next", recipeIds: ["oxc"] },
        { name: "api", templateId: "gin-api", recipeIds: [] },
      ],
    },
    { cwd: "/tmp/work" },
  );
  console.log(stackResult.members.map((m) => m.outputDirectory));
}
```

## Errors

| 错误 | 触发原因 |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | 无效配置、非空目标目录、计划/输出验证失败 |
| `ScaffoldCommitError` (backup/temp paths on the error) | 文件系统/提交失败 |

编程 API 不使用退出码。

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` 运行离线的结构、agent 文档/skill、manifest/依赖以及 `.env` 合规性验证，并返回结构化的 `ProjectCheckReport`（`schemaVersion: 1`、`ok`、`summary`、`diagnostics`、`appliedFixes?`）。

## Stability

`zealakit/api` 遵循 [stability.zh-CN.md](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md)：运行时导出列表由 `tests/unit/api-public-exports.test.ts` 锁定，打包后的 tarball 会通过 `pnpm test:pack` 进行安装、执行和类型检查。
