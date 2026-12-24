# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit can be used from TypeScript without invoking the CLI. The API is a thin façade over the same registry, metadata query layer, scaffold pipeline, and structural compliance checker used by the CLI.

**Distribution:** the npm package `zealakit` ships the API as the `zealakit/api` subpath (ESM, with bundled types) next to the CLI. Inside this repo the same code is `@zealakit/core` plus `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python` / `@zealakit/ecosystem-rust` / `@zealakit/ecosystem-godot`.

```ts
import {
  createZealakit,
  goEcosystem,
  godotEcosystem,
  nodeEcosystem,
  pythonEcosystem,
  rustEcosystem,
} from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- No terminal, TTY, `@clack/prompts` or `process.exit` is involved.

## Register ecosystems

Registration is explicit and safe; `createZealakit` never imports ecosystem packages dynamically. Use only the ecosystems you need.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

All five ecosystems:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem, godotEcosystem],
});
```

- Duplicate or unknown ecosystem ids throw before any registration side effect.
- Each `createZealakit()` call creates an isolated `Registry` instance (scoped via `AsyncLocalStorage`) so multiple instances with different ecosystems never leak state across each other.

## Metadata

All results are detached snapshots with deterministic ordering.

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

Planning never writes files or creates directories.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- Runs the same staging → validate → atomic commit pipeline as the CLI, including manifest merging, `.cursor → .agents`, and generated-output validation.
- Refuses invalid configs and non-empty destination directories (non-interactive `yes` semantics) before writing.
- `recipeIds` in the result match the planned resolved recipe set.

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

| Error | Raised by |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | invalid config, non-empty target, plan/output validation |
| `ScaffoldCommitError` (backup/temp paths on the error) | filesystem/commit failures |

No exit codes are used by the programmatic API.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` runs offline structural, agent-doc/skill, manifest/dependency, and `.env` compliance verification, returning a structured `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Stability

`zealakit/api` follows [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md): the runtime export list is locked by `tests/unit/api-public-exports.test.ts`, and the packed tarball is installed, executed and type-checked by `pnpm test:pack`.
