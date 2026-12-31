# Fehler beheben und beitragen

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [Deliverables](../deliverables/deliverables.de-DE.md)

| Symptom | Wahrscheinliche Ursache | Nächster Befehl |
| --- | --- | --- |
| `satellite_missing` und Exit `3` | Das pack ist weder neben der CLI noch im User-Tools-Store installiert | Die Diagnose lesen, dann `zealakit setup` ausführen und dieses pack behalten. Die beta.13-pack-Pakete sind auf npm weiterhin unveröffentlicht |
| `Choose a project root with a valid zealakit.json.` | Der Befehl lief außerhalb des erzeugten Projekts | `cd` in das Projekt, oder `--cwd` bei Befehlen übergeben, die es annehmen |
| `Provide a readable docs/product/context.json` | Funktionsbefehle liefen, bevor der Produktkontext existierte | `docs/product/context.json` kopieren oder schreiben, dann erneut versuchen |
| `No artifacts match that feature ID.` | Die ID fehlt im Inventar oder im Kontext | `features` in `docs/product/context.json` lesen und diese ID verwenden |
| Artefaktstatus `stale` | Eingaben, `kind`, `path` oder ein Upstream-Artefakt haben sich geändert | `review --check-artifacts --feature F-EXPORT`, prüfen, dann erneut aufzeichnen |
| `create` meldet `unknown option '--cwd'` | `create` nutzt das aktuelle Verzeichnis | Zuerst `cd` in das Arbeitsverzeichnis |
| Die veröffentlichte CLI hat kein `recipe resolve` oder `plugin install` | npm `latest` ist weiterhin `1.0.0-beta.12` | `zealakit --version` prüfen. Diese Befehle brauchen `1.0.0-beta.13` |

Das Contributor-Setup, die Repository-Struktur und die Maintainer-Prüfungen sind nach [Beitragen](../contributing/contributing.de-DE.md) umgezogen.
