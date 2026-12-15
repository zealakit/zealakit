# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit можно использовать из TypeScript без вызова CLI. API представляет собой тонкий фасад поверх того же реестра, слоя запросов метаданных, конвейера генерации и проверки структурного соответствия, которые использует CLI.

**Распространение:** npm-пакет `zealakit` поставляет API как подпуть `zealakit/api` (ESM, со встроенными типами) рядом с CLI. Внутри этого репозитория тот же код находится в `@zealakit/core` плюс `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`.

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- Терминал, TTY, `@clack/prompts` и `process.exit` не используются.

## Register ecosystems

Регистрация явная и безопасная; `createZealakit` никогда не импортирует пакеты экосистем динамически. Подключайте только нужные вам экосистемы.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

Все три экосистемы:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- Дублирующиеся или неизвестные идентификаторы экосистем выбрасывают исключение до любых побочных эффектов регистрации.
- Каждый вызов `createZealakit()` создаёт изолированный экземпляр `Registry` (ограниченный через `AsyncLocalStorage`), поэтому несколько экземпляров с разными экосистемами никогда не смешивают состояние друг с другом.

## Metadata

Все результаты представляют собой независимые снимки с детерминированным порядком.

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

Планирование никогда не записывает файлы и не создаёт директории.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- Запускает тот же конвейер staging → validate → atomic commit, что и CLI, включая слияние манифеста, `.cursor → .agents` и валидацию сгенерированного результата.
- Отклоняет некорректные конфигурации и непустые целевые директории (неинтерактивная семантика `yes`) до записи.
- `recipeIds` в результате соответствуют запланированному разрешённому набору recipe.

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

| Ошибка | Источник |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | некорректная конфигурация, непустая цель, валидация плана/результата |
| `ScaffoldCommitError` (пути резервного копирования/временные пути в ошибке) | сбои файловой системы/фиксации |

Программный API не использует коды возврата.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` выполняет автономную проверку соответствия структуры, документации/skill агента, манифеста/зависимостей и `.env`, возвращая структурированный `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Stability

`zealakit/api` следует [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md): список экспортов времени выполнения зафиксирован в `tests/unit/api-public-exports.test.ts`, а собранный tarball устанавливается, выполняется и проверяется по типам с помощью `pnpm test:pack`.
