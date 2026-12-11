# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit kann aus TypeScript heraus verwendet werden, ohne die CLI aufzurufen. Die API ist eine schlanke Fassade über dieselbe Registry, Metadaten-Abfrageschicht, Scaffold-Pipeline und den Struktur-Konformitätsprüfer, die auch von der CLI verwendet werden.

**Distribution:** Das npm-Paket `zealakit` liefert die API als Subpath `zealakit/api` (ESM, mit gebündelten Typen) neben der CLI aus. Innerhalb dieses Repositories entspricht derselbe Code `@zealakit/core` plus `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`.

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- Es sind weder Terminal, TTY, `@clack/prompts` noch `process.exit` beteiligt.

## Register ecosystems

Die Registrierung ist explizit und sicher; `createZealakit` importiert niemals Ökosystem-Pakete dynamisch. Verwenden Sie nur die Ökosysteme, die Sie benötigen.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

Alle drei Ökosysteme:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- Doppelte oder unbekannte Ökosystem-IDs werfen einen Fehler, bevor irgendein Registrierungs-Seiteneffekt auftritt.
- Jeder Aufruf von `createZealakit()` erstellt eine isolierte `Registry`-Instanz (über `AsyncLocalStorage` abgegrenzt), sodass mehrere Instanzen mit unterschiedlichen Ökosystemen niemals Zustand miteinander teilen.

## Metadata

Alle Ergebnisse sind losgelöste Snapshots mit deterministischer Sortierung.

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

Die Planung schreibt niemals Dateien und erstellt keine Verzeichnisse.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- Führt dieselbe Staging → Validate → Atomic-Commit-Pipeline wie die CLI aus, einschließlich Manifest-Zusammenführung, `.cursor → .agents` und Validierung der generierten Ausgabe.
- Lehnt ungültige Konfigurationen und nicht-leere Zielverzeichnisse (nicht-interaktive `yes`-Semantik) vor dem Schreiben ab.
- `recipeIds` im Ergebnis stimmt mit dem geplanten aufgelösten Recipe-Set überein.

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

| Fehler | Ausgelöst durch |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | ungültige Konfiguration, nicht-leeres Ziel, Plan-/Ausgabevalidierung |
| `ScaffoldCommitError` (Backup-/Temp-Pfade am Fehlerobjekt) | Dateisystem-/Commit-Fehler |

Die programmatische API verwendet keine Exit-Codes.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` führt eine Offline-Prüfung auf Struktur-, Agenten-Doku-/Skill-, Manifest-/Abhängigkeits- und `.env`-Konformität durch und gibt einen strukturierten `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`) zurück.

## Stability

`zealakit/api` folgt [stability.de-DE.md](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md): Die Laufzeit-Exportliste wird durch `tests/unit/api-public-exports.test.ts` gesichert, und der gepackte Tarball wird mit `pnpm test:pack` installiert, ausgeführt und typgeprüft.
