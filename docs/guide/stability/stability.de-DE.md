# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit befindet sich noch in der Beta-Phase: Nichts hier ist endgültig, und in diesem Zyklus ist kein stabiles Release geplant. Diese Seite listet auf, was ein zukünftiges stabiles Release beibehalten soll, sowie die Tests, die jeden Punkt **heute** festschreiben. Bis dahin kann sich der Vertrag ändern — aber nur bewusst: Eine Änderung, die einen Vertragstest bricht, erfordert einen **Breaking**-Eintrag in `CHANGELOG.md` im selben Pull Request.

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| CLI-Befehle und -Flags (`create`, `check`, `add`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `mcp`) | `tests/unit/contract-cli.test.ts` vergleicht jedes `--help` mit `tests/fixtures/help/*.txt` | `UPDATE_SNAPSHOTS=1 pnpm test:unit` und Diff prüfen |
| Exit-Codes `0` ok · `1` intern · `2` Verwendung · `3` Validierungs-/Prüffehler | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`, `schemaVersion` 1 | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, Fixtures `tests/fixtures/projects/*-beta4` und `*-beta6` | Neue Felder sind additiv; eine andere Struktur benötigt `schemaVersion` 2 |
| `info --json` (`schemaVersion: 5`), `create --json`, `create --dry-run --json`, `check --json`, `add --json`, `doctor --json`, `outdated --json` | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Additive Felder sind in Ordnung; das Entfernen/Umbenennen eines Pflichtfelds ist breaking |
| Programmatische API: `@zealakit/core` und `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` fixiert die Runtime-Exporte | `./internal` hat **keinerlei** Stabilitätsversprechen |
| `zealakit.json` für Stacks, `schemaVersion` 2 (`schema/zealakit-stack.schema.json`); `recipe.json` (`schema/recipe.schema.json`); `create --stack --json` (`schema/stack-result.schema.json`) | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | v1-Projektmanifeste bleiben lesbar; v2 erscheint nur an einem Stack-Root |
| MCP-Toolnamen und Protokoll-Handshake (`zealakit mcp` — 10 Tools inkl. `plan_stack`, `create_stack`, `check`) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Neue Tools sind additiv; Umbenennen/Entfernen eines Tools ist breaking |
| `zealakit/api`-Typen und Runtime im gepackten Tarball | `pnpm test:pack` (führt es aus und prüft die Typen) | — |
| Ökosystem-IDs (`node`, `go`, `python`) in `zealakit.json`, `info --ecosystem` und den Schemas | `schema/*.json`, `tests/unit/ecosystem-parity.test.ts`, `tests/unit/python-ecosystem.test.ts` | Neue Ökosysteme sind additiv |
| Upgrade-Pfad: Projekte aus einer früheren Beta funktionieren weiterhin mit `check`, `add`, `doctor`, `outdated` | `tests/unit/contract-fixtures.test.ts` | Fixtures nur neu generieren, um eine neue Beta hinzuzufügen, niemals um einen Bruch zu verbergen |

Die Schemas validieren den _Umschlag_ jeder Ausgabe (Pflichtschlüssel, Enums, Typen). Felder innerhalb von `info`-Metadaten-Payloads dürfen wachsen.

## Rules

1. **Additives ist frei.** Neue Befehle, Flags, optionale JSON-Felder, Recipes und Templates erfordern keine Vertragsänderung.
2. **Breaking erfordert einen Hinweis.** Das Entfernen oder Umbenennen eines Befehls, Flags, Pflicht-JSON-Felds, Exit-Codes oder `zealakit.json`-Felds erfordert einen „Breaking“-Eintrag in `CHANGELOG.md` sowie aktualisierte Snapshots/Schemas in derselben Änderung.
3. **Vor dem Entfernen als veraltet markieren.** Ein veralteter Befehl oder ein veraltetes Flag gibt eine Warnung aus und wird mindestens eine Beta lang als veraltet dokumentiert, bevor es entfernt wird.
4. **Das generierte Projekt ist nicht abgedeckt.** Die _Inhalte_ von Templates und Recipes ändern sich zwischen Releases; nutzen Sie `zealakit outdated` / `zealakit add`, um Unterschiede zu sehen und anzuwenden.

## Removed

- **Project-Discovery-Subsystem (`1.0.0-beta.6`):** entfernt wurden `zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `zealakit.discovery`, `schema/discovery-response.schema.json`, `INFO_SCHEMA_VERSION`-4-Felder (`projectTypes`, `capabilities`, `discovery`) und `ZealakitApiError`.
- `zealakit [name] -t … -w …` (die Root-Scaffold-Form) — entfernt; beendet mit `2` und einem Hinweis auf `zealakit create`. `zealakit --info` bleibt ein Alias für `zealakit info`.

## Currently deprecated

Nichts.

## Experimental

Derzeit ist nichts als experimentell markiert.
