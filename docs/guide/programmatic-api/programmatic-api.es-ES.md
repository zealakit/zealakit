# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit puede utilizarse desde TypeScript sin invocar la CLI. La API es una fachada ligera sobre el mismo registro, capa de consulta de metadatos, pipeline de generación y verificador de cumplimiento estructural que utiliza la CLI.

**Distribución:** el paquete npm `zealakit` incluye la API como la subruta `zealakit/api` (ESM, con tipos incluidos) junto a la CLI. Dentro de este repositorio, el mismo código es `@zealakit/core` más `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`.

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- No interviene terminal, TTY, `@clack/prompts` ni `process.exit`.

## Register ecosystems

El registro es explícito y seguro; `createZealakit` nunca importa paquetes de ecosistemas dinámicamente. Usa solo los ecosistemas que necesites.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

Los tres ecosistemas:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- Los IDs de ecosistema duplicados o desconocidos lanzan un error antes de cualquier efecto secundario de registro.
- Cada llamada a `createZealakit()` crea una instancia aislada de `Registry` (con ámbito mediante `AsyncLocalStorage`), de modo que múltiples instancias con distintos ecosistemas nunca filtran estado entre sí.

## Metadata

Todos los resultados son instantáneas independientes con ordenación determinista.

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

La planificación nunca escribe archivos ni crea directorios.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- Ejecuta el mismo pipeline de staging → validate → atomic commit que la CLI, incluyendo fusión de manifiesto, `.cursor → .agents` y validación de la salida generada.
- Rechaza configuraciones inválidas y directorios de destino no vacíos (semántica no interactiva de `yes`) antes de escribir.
- `recipeIds` en el resultado coincide con el conjunto de recipes resuelto en el plan.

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

| Error | Lanzado por |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | configuración inválida, destino no vacío, validación de plan/salida |
| `ScaffoldCommitError` (rutas de respaldo/temporales en el error) | fallos del sistema de archivos/commit |

La API programática no utiliza códigos de salida.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` ejecuta una verificación sin conexión de cumplimiento estructural, de documentación/skills de agente, de manifiesto/dependencias y de `.env`, devolviendo un `ProjectCheckReport` estructurado (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Stability

`zealakit/api` sigue [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md): la lista de exportaciones en tiempo de ejecución está bloqueada por `tests/unit/api-public-exports.test.ts`, y el tarball empaquetado se instala, ejecuta y comprueba con tipos mediante `pnpm test:pack`.
