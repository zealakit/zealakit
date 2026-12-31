# Programmatische API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Nutzen Sie Zealakit direkt aus TypeScript (Node.js 22.12+, ohne TTY/`@clack/prompts`/`process.exit`). Das npm-Paket `zealakit` liefert die ESM-API mit gebündelten Typen unter **`zealakit/api`** und kapselt dieselbe Registry-, Metadaten-, Scaffold- und Konformitätspipeline wie die CLI.

In diesem Repo re-exportiert die API `@zealakit/core` plus alle 5 Ökosystemmodule (`node`, `go`, `python`, `rust`, `godot`).

## Ökosysteme registrieren

Die Registrierung ist explizit — `createZealakit` importiert Ökosysteme nie dynamisch. Jeder Aufruf erstellt eine isolierte `Registry` (`AsyncLocalStorage`), damit getrennte Instanzen keinen Zustand leaken.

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

Doppelte oder unbekannte Ökosystem-IDs werfen, bevor irgendein Seiteneffekt eintritt.

## Metadaten & Planung (schreibgeschützt)

Alle Metadaten-Snapshots sind losgelöst und deterministisch sortiert. Die Planung schreibt nie Dateien.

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

`scaffold.create` führt Staging → Validierung → atomaren Commit aus und lehnt ungültige Konfigurationen oder nicht leere Ziele vor dem Schreiben ab.

## Multi-App-Stacks (`monorepo` und `polyrepo`)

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

## Bestehende Projekte

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` führt Offline-Prüfungen von Struktur, skill, Manifest, Abhängigkeiten und `.env` aus und liefert `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Fehler & Stabilität

| Fehler | Ausgelöst von |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | Ungültige Konfiguration, nicht leeres Ziel, Plan-/Ausgabevalidierung |
| `ScaffoldCommitError` (Backup-/Temp-Pfade) | Dateisystem- oder Commit-Fehler |

`zealakit/api` nutzt Exceptions statt Exit-Codes. Runtime-Exporte sind durch `tests/unit/api-public-exports.test.ts` festgeschrieben und durch `pnpm test:pack` smoke-getestet — siehe [Stabilitätsvertrag](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md).
