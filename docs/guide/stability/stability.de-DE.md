# Stabilitätsvertrag (Entwurf)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit ist in der Beta (`v1.0.0-beta.13`). Diese Seite listet, was der stabile `1.0.0`-Vertrag bewahren soll, und die Tests, die jeden Punkt heute festschreiben. Jede Breaking-Änderung erfordert einen **Breaking**-Eintrag in `CHANGELOG.md` im selben PR.

## Abgedeckte Verträge

| Vertrag | Festgeschrieben durch | Aktualisierungspfad |
| --- | --- | --- |
| CLI-Befehle & Flags (`create`, `check`, `add`, `deps`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `tools`, `mcp`, `analyze`, `plan`, `review`, `workflow`, `uxui`, `image`, `video`, `audio`, `3d`, `setup`) | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| Exit-Codes (`0` ok · `1` intern · `2` Nutzung · `3` Validierungs-/Sicherheits-/check-Fehler) | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, Fixtures `*-beta4` / `*-beta6` | Additive Felder ok; neue Form braucht `schemaVersion: 2` |
| JSON-Umschläge (`info` v5, `create`, `create --dry-run`, `check`, `add`, `doctor`, `outdated`, `workflow`) | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | Additive Felder ok; Entfernen/Umbenennen erforderlicher Felder ist breaking |
| Stack-Manifest (`schemaVersion: 2`), `recipe.json`, `create --stack --json` | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | v1-Manifeste bleiben lesbar |
| Programmatische API (`zealakit/api`, `@zealakit/core`, `@zealakit/core/ecosystem`) | `tests/unit/api-public-exports.test.ts`, `pnpm test:pack` | `./internal` hat **keine** Stabilitätszusage |
| MCP-Server (`zealakit mcp` — 17 Tools) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | Neue Tools sind additiv; Umbenennen/Entfernen ist breaking |
| Ökosystem-IDs (`node`, `go`, `python`, `rust`, `godot`) | `schema/*.json`, `tests/unit/*ecosystem*.test.ts`, `tests/unit/game-scope-templates.test.ts` | Neue Ökosysteme sind additiv |
| Kompatibilität früherer Beta-Projekte (`check`, `add`, `doctor`, `outdated`) | `tests/unit/contract-fixtures.test.ts` | Fixtures nie neu erzeugen, um einen Bruch zu verbergen |

Schemas validieren jeden Ausgabe-_Umschlag_ (erforderliche Schlüssel, Enums, Typen); `info`-Metadaten-Payloads dürfen additiv wachsen.

## Regeln

1. **Additiv ist frei:** Neue Befehle, Flags, optionale JSON-Felder, recipes und templates brauchen keine Vertragsanhebung.
2. **Breaking braucht einen Hinweis:** Das Entfernen oder Umbenennen eines Befehls, Flags, erforderlichen Felds, Exit-Codes oder Manifestfelds erfordert einen **Breaking**-Eintrag in `CHANGELOG.md` plus aktualisierte Snapshots/Schemas.
3. **Zuerst als veraltet markieren:** Mindestens eine Prerelease lang eine Warnung ausgeben und veraltete Befehle/Flags dokumentieren, bevor sie entfernt werden.
4. **Erzeugter Code ist nicht festgeschrieben:** template- und recipe-_Inhalte_ entwickeln sich zwischen Releases; vergleichen Sie über `zealakit outdated` / `zealakit add`.

## Entfernt / Veraltet / Experimentell

- **Entfernt (`1.0.0-beta.6`):** Project-Discovery-Subsystem (`zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `schema/discovery-response.schema.json`, Felder von `INFO_SCHEMA_VERSION` 4, `ZealakitApiError`) und die Stammform `zealakit [name] -t ... -w ...` (beendet sich mit `2` und verweist auf `zealakit create`). `zealakit --info` bleibt ein Alias von `zealakit info`.
- **Entfernt (Product-Factory-Schwenk):** Aliase `brainstorm` / `analytic` (beenden sich mit `2` und verweisen auf `zealakit analyze --focus brd|prd`).
- **Derzeit veraltet:** Keine.
- **Experimentell:** Keine (optionales `gpui-app` folgt dem Pre-1.0-Upstream-GPUI; `bloom` folgt `~0.4.16`).
