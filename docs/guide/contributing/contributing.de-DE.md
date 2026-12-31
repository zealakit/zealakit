# Zu Zealakit beitragen

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [Fehlerbehebung](../troubleshoot/troubleshoot.de-DE.md)

Diese Seite ersetzt die frühere Stammdatei `README_DEV.md`. Die Benutzerdokumentation beginnt bei der [README](https://github.com/zealakit/zealakit/blob/main/README.md) und den [Benutzerhandbüchern](../README.md).

## Repository-Struktur

Dieses pnpm-Monorepo bereitet 6 Veröffentlichungsziele vor: das Stamm-`zealakit` plus `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia` und `@zealakit/zlk-pack-3d`. `internal/*` und `packages/cli` bleiben privat.

| Bereich | Pfad |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Packs | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Core und API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| Templates und recipes | `templates/`, `recipes/` |
| Schemas | `schema/` |
| Benutzerdokumentation | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## Eigentum an Metadaten

| Daten                                         | Eigentümer                           |
| --------------------------------------------- | ------------------------------------ |
| Scopes, Kategorien, UI-Frameworks, Ökosysteme | `internal/core/src/constants/`       |
| Template- und recipe-Registry                 | `packages/pack-coding/ecosystems/`   |
| `info --json`-Abfragen                        | `internal/core/src/info/`            |
| Konformitätsprüfungen                         | `internal/core/src/project/check.ts` |
| CLI-Flags und Paketmetadaten                  | `packages/cli/src/`                  |

`zealakit info --json` liest die Live-Registry. Ungültige Filter beenden sich mit `2`. Dieser Checkout meldet Schemaversion `5`, 31 templates und 96 recipes.

## Dokumentation und Paketierung

Öffentliche Übersichtsseiten liegen unter `docs/overview/`. `pnpm docs:check` validiert diese Übersichtseinheit und ihre Übersetzungen. Das Stamm-Tarball liefert `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/` und `skills/` aus. Es liefert keine Maintainer-Notizen aus.

Gemeinsame skills liegen in `recipes/_shared/`. Führen Sie `pnpm sync:skills` aus, nachdem Sie sie bearbeitet haben. `pnpm check:skills` prüft die Übereinstimmung.

Die beta.13-Anforderungen stehen in der [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md). Die Verträge stehen in der [technischen Spezifikation](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md).

## Editor und Prüfungen

Nutzen Sie Oxlint und Oxfmt. Typbewusste Prüfungen laufen über `pnpm typecheck`.

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

Release-Schritte bleiben in der [Release-Anleitung](../release/release.de-DE.md). Die Veröffentlichung braucht eine gesonderte Autorisierung. Diese Seite autorisiert sie nicht.
