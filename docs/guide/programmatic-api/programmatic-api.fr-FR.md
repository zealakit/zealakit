# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit peut être utilisé depuis TypeScript sans invoquer la CLI. L'API est une façade légère au-dessus du même registre, de la même couche de requête de métadonnées, du même pipeline de génération et du même vérificateur de conformité structurelle utilisés par la CLI.

**Distribution :** le paquet npm `zealakit` fournit l'API via le sous-chemin `zealakit/api` (ESM, avec types intégrés) à côté de la CLI. Dans ce dépôt, le même code correspond à `@zealakit/core` plus `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`.

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- Aucun terminal, TTY, `@clack/prompts` ou `process.exit` n'est impliqué.

## Register ecosystems

L'enregistrement est explicite et sûr ; `createZealakit` n'importe jamais dynamiquement les paquets d'écosystèmes. Utilisez uniquement les écosystèmes dont vous avez besoin.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

Les trois écosystèmes :

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- Les identifiants d'écosystème en double ou inconnus lèvent une erreur avant tout effet de bord d'enregistrement.
- Chaque appel à `createZealakit()` crée une instance isolée de `Registry` (portée via `AsyncLocalStorage`) afin que plusieurs instances avec différents écosystèmes ne fuient jamais d'état entre elles.

## Metadata

Tous les résultats sont des instantanés détachés avec un ordre déterministe.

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

La planification n'écrit jamais de fichiers et ne crée jamais de répertoires.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- Exécute le même pipeline staging → validate → atomic commit que la CLI, y compris la fusion de manifeste, `.cursor → .agents` et la validation de la sortie générée.
- Refuse les configurations invalides et les répertoires cibles non vides (sémantique `yes` non interactive) avant d'écrire.
- `recipeIds` dans le résultat correspond à l'ensemble de recipes résolu dans le plan.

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

| Erreur | Levée par |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | configuration invalide, cible non vide, validation du plan/de la sortie |
| `ScaffoldCommitError` (chemins de sauvegarde/temporaires sur l'erreur) | échecs système de fichiers/validation |

Aucun code de sortie n'est utilisé par l'API programmatique.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` exécute une vérification hors ligne de conformité structurelle, de docs/skills d'agent, de manifeste/dépendances et de `.env`, et retourne un `ProjectCheckReport` structuré (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Stability

`zealakit/api` suit [stability.fr-FR.md](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) : la liste des exports à l'exécution est verrouillée par `tests/unit/api-public-exports.test.ts`, et l'archive tarball empaquetée est installée, exécutée et vérifiée par typage via `pnpm test:pack`.
