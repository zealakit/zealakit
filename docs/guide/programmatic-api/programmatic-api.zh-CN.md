# 编程 API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

直接从 TypeScript 使用 Zealakit（Node.js 22.12+，零 TTY/`@clack/prompts`/`process.exit`）。`zealakit` npm 包在 **`zealakit/api`** 提供 ESM API 和捆绑类型，包装与 CLI 相同的注册表、元数据、scaffold 和合规流水线。

在本仓库内，API 重新导出 `@zealakit/core` 以及全部 5 个生态模块（`node`、`go`、`python`、`rust`、`godot`）。

## 注册生态

注册是显式的 — `createZealakit` 从不动态导入生态。每次调用都会创建一个隔离的 `Registry`（`AsyncLocalStorage`），因此不同实例不会泄漏状态。

```ts
import {
  createZealakit,
  goEcosystem,
  godotEcosystem,
  nodeEcosystem,
  pythonEcosystem,
  rustEcosystem,
} from "zealakit/api";

const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem, godotEcosystem],
});
```

重复或未知的生态 id 会在任何副作用之前抛出。

## 元数据与规划（只读）

所有元数据快照都是分离的，并按确定性排序。规划从不写入文件。

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();

const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);
console.log(plan.blockers);
```

## 写入项目文件

```ts
if (plan.blockers.length === 0) {
  const result = await zealakit.scaffold.create(
    { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
    { cwd: "/tmp/work" },
  );
  console.log(result.outputDirectory);
}
```

`scaffold.create` 运行 staging → validate → 原子提交，并在写入之前拒绝无效配置或非空目标。

## 多应用 Stack（`monorepo` 和 `polyrepo`）

同时使用 Next.js 和 Go 时请选择 `polyrepo`。`monorepo` 仅支持 Node.js 模板。

```ts
const stack = {
  projectName: "shop",
  mode: "polyrepo" as const,
  members: [
    { name: "web", templateId: "next", recipeIds: ["oxc"] },
    { name: "api", templateId: "gin-api", recipeIds: [] },
  ],
};
const options = { cwd: "/tmp/work" };
const stackPlan = zealakit.scaffold.planStack(stack, options);
if (stackPlan.blockers.length === 0) {
  const stackResult = await zealakit.scaffold.createStack(stack, options);
  console.log(stackResult.members.map((m) => m.outputDirectory));
}
```

## 已有项目

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` 运行离线的结构、skill、manifest、依赖和 `.env` 检查，并返回 `ProjectCheckReport`（`schemaVersion: 1`、`ok`、`summary`、`diagnostics`、`appliedFixes?`）。

## 错误与稳定性

| 错误                                   | 由谁抛出                          |
| -------------------------------------- | --------------------------------- |
| `ScaffoldValidationError` (`errors[]`) | 无效配置、非空目标、计划/输出校验 |
| `ScaffoldCommitError`（备份/临时路径） | 文件系统或提交失败                |

`zealakit/api` 使用异常而不是退出码。运行时导出由 `tests/unit/api-public-exports.test.ts` 锁定，并由 `pnpm test:pack` 做冒烟测试 — 见[稳定性契约](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md)。
