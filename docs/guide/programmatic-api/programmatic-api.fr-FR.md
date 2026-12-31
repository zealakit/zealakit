# API programmatique

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Utilisez Zealakit directement depuis TypeScript (Node.js 22.12+, sans TTY/`@clack/prompts`/`process.exit`). Le paquet npm `zealakit` livre l'API ESM avec les types inclus à **`zealakit/api`**, en encapsulant le même registre, les mêmes métadonnées, le même scaffold et le même pipeline de conformité que le CLI.

Dans ce dépôt, l'API réexporte `@zealakit/core` plus les 5 modules d'écosystème (`node`, `go`, `python`, `rust`, `godot`).

## Enregistrer les écosystèmes

L'enregistrement est explicite — `createZealakit` n'importe jamais dynamiquement les écosystèmes. Chaque appel crée un `Registry` isolé (`AsyncLocalStorage`) afin que des instances séparées ne fuient jamais d'état.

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

Des id d'écosystème en double ou inconnus lèvent une erreur avant tout effet de bord.

## Métadonnées et planification (lecture seule)

Tous les instantanés de métadonnées sont détachés et triés de façon déterministe. La planification n'écrit jamais de fichiers.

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

`scaffold.create` exécute staging → validate → commit atomique et rejette les configs invalides ou les destinations non vides avant d'écrire.

## Stacks multi-applications (`monorepo` et `polyrepo`)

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

## Projets existants

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` exécute les contrôles hors ligne de structure, skill, manifest, dépendance et `.env` et renvoie `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Erreurs et stabilité

| Erreur | Levée par |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | Config invalide, cible non vide, validation du plan/de la sortie |
| `ScaffoldCommitError` (chemins de sauvegarde/temporaires) | Échec du système de fichiers ou du commit |

`zealakit/api` utilise des exceptions plutôt que des codes de sortie. Les exports d'exécution sont verrouillés par `tests/unit/api-public-exports.test.ts` et testés en fumée par `pnpm test:pack` — voir [Contrat de stabilité](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md).
