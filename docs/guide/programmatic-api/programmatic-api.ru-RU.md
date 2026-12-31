# Программный API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Используйте Zealakit напрямую из TypeScript (Node.js 22.12+, без TTY/`@clack/prompts`/`process.exit`). Пакет npm `zealakit` поставляет ESM API со встроенными типами в **`zealakit/api`**, оборачивая тот же реестр, метаданные, scaffold и конвейер соответствия, что и CLI.

Внутри этого репозитория API реэкспортирует `@zealakit/core` плюс все 5 модулей экосистем (`node`, `go`, `python`, `rust`, `godot`).

## Регистрация экосистем

Регистрация явная — `createZealakit` никогда не импортирует экосистемы динамически. Каждый вызов создаёт изолированный `Registry` (`AsyncLocalStorage`), поэтому отдельные экземпляры никогда не протекают состоянием.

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

Повторяющиеся или неизвестные id экосистем выбрасывают исключение до любого побочного эффекта.

## Метаданные и планирование (только чтение)

Все снимки метаданных отсоединены и отсортированы детерминированно. Планирование никогда не записывает файлы.

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();

const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);
if (plan.blockers.length === 0) {
  const result = await zealakit.scaffold.create(
    { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
    { cwd: "/tmp/work" },
  );
  console.log(result.outputDirectory);
}
```

`scaffold.create` выполняет staging → validate → atomic commit и отклоняет недействительные конфигурации или непустые назначения до записи.

## Стеки из нескольких приложений (`monorepo` и `polyrepo`)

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

## Существующие проекты

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` выполняет офлайн-проверки структуры, skill, манифеста, зависимостей и `.env` и возвращает `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Ошибки и стабильность

| Ошибка | Кто поднимает |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | Недействительная конфигурация, непустая цель, проверка плана/вывода |
| `ScaffoldCommitError` (пути backup/temp) | Сбой файловой системы или commit |

`zealakit/api` использует исключения, а не коды выхода. Экспорты runtime зафиксированы в `tests/unit/api-public-exports.test.ts` и проверяются дымовым тестом `pnpm test:pack` — см. [Контракт стабильности](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md).
