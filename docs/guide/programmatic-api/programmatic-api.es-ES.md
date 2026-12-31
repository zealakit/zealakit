# API programática

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Usa Zealakit directamente desde TypeScript (Node.js 22.12+, sin TTY/`@clack/prompts`/`process.exit`). El paquete npm `zealakit` envía la API ESM con tipos incluidos en **`zealakit/api`**, envolviendo el mismo registro, metadatos, scaffold y canal de conformidad que el CLI.

Dentro de este repositorio, la API reexporta `@zealakit/core` más los 5 módulos de ecosistema (`node`, `go`, `python`, `rust`, `godot`).

## Registrar ecosistemas

El registro es explícito: `createZealakit` nunca importa ecosistemas de forma dinámica. Cada llamada crea un `Registry` aislado (`AsyncLocalStorage`) para que instancias separadas nunca filtren estado.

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

Los ids de ecosistema duplicados o desconocidos lanzan un error antes de cualquier efecto secundario.

## Metadatos y planificación (solo lectura)

Todas las instantáneas de metadatos están separadas y ordenadas de forma determinista. La planificación nunca escribe archivos.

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

`scaffold.create` ejecuta preparación → validación → confirmación atómica y rechaza configuraciones no válidas o destinos no vacíos antes de escribir.

## Stacks multiaplicación (`monorepo` y `polyrepo`)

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

## Proyectos existentes

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` ejecuta comprobaciones sin conexión de estructura, skill, manifiesto, dependencias y `.env`, y devuelve `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Errores y estabilidad

| Error | Lo lanza |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | Configuración no válida, destino no vacío, validación del plan/salida |
| `ScaffoldCommitError` (rutas de copia/temporal) | Fallo del sistema de archivos o de la confirmación |

`zealakit/api` usa excepciones en lugar de códigos de salida. Las exportaciones de runtime están fijadas por `tests/unit/api-public-exports.test.ts` y se prueban con `pnpm test:pack`; consulta [Contrato de estabilidad](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md).
