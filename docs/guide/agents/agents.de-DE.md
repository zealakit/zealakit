# Mit einem AI-Agenten arbeiten

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [Funktions-Walkthrough](../feature/feature.de-DE.md)

Installieren Sie zuerst die CLI, wie unter [Start](../../overview/overview.de-DE.md#install) beschrieben. Geben Sie dem Agenten den Projektpfad, die Funktions-ID und den nächsten Befehl. Fügen Sie das ganze Repository nur ein, wenn eine kurze Übergabe nicht reicht. Fragen Sie das vollständige Workflow-Paket nur an, wenn die Zusammenfassung blocked ist oder eine Referenz weglässt, die Sie brauchen.

## Als AI-plugin nutzen

Claude, Codex, DSH, Antigravity und Grok nutzen ein plugin:

```bash
zealakit plugin install claude
zealakit plugin install
```

Installieren Sie für einen Agenten, der nicht auf dieser Liste steht, den skill im Projektordner:

```bash
zealakit skill install
```

Nach `zealakit plugin install` können Claude, Codex, DSH, Antigravity und Grok die Stage-Befehle `/zlk-*` ausführen. Fügen Sie die Anfrage auf derselben Zeile hinzu. Sie können so beginnen:

```text
/zlk-analyze Write the product facts for a todo app
```

| Befehl | Was der Agent tut |
| --- | --- |
| `/zlk-analyze` | Schreibt Discovery und Geschäftsanalyse unter `docs/product/` |
| `/zlk-plan` | Schreibt den Phasenplan und hält für Ihre Freigabe an |
| `/zlk-uxui` | Schreibt eine textuelle UX/UI-Spezifikation. Braucht `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Zeigt die Codeänderung in der Vorschau, wartet auf Freigabe, schreibt und prüft dann. Der Agent fragt, bevor er `@zealakit/zlk-pack-coding` nutzt |
| `/zlk-create-image` | Bereitet die Bildspezifikation und den Asset-Plan vor. Braucht `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Bereitet das Video-Storyboard vor. Braucht `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Bereitet das Audio-Cue-Sheet vor. Braucht `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Erstellt das 3D-Modell aus der freigegebenen Analyse und dem Plan. Nutzt ein vorhandenes 3D-plugin, einen vorhandenen 3D-skill oder ein vorhandenes 3D-Werkzeug, wenn eines da ist. Schlägt Sculta nur vor, wenn keines vorhanden ist |
| `/zlk-review` | Schreibt den Review-Bericht |
| `/zlk-workflow` | Führt die ausgewählten Stages aus einer gemeinsamen Analyse aus |

> Hinweis für Claude und Codex: Claude nutzt `/zealakit:analyze` und behält weiterhin den älteren Namen `/zealakit:zlk-analyze`. Codex nutzt `$zlk-analyze` und `$analyze`. Wenn Codex den plugin-Namen nutzt, tippen Sie `$zealakit:zlk-analyze` oder `$zealakit:analyze`. Wenn ein Befehl fehlt, starten Sie eine neue Agent-Sitzung.

Sie entscheiden weiterhin über das Produkt, geben den Plan frei und prüfen jeden Screenshot oder jedes Video.

## Kompakte Zusammenfassung

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Die geprüfte JSON-Zusammenfassung für Contact Desk blieb unter dem Budget von 4096 Bytes, einschließlich des abschließenden Zeilenumbruchs. Die Implementierung begrenzt die serialisierte Zusammenfassung auf 4096 UTF-8-Bytes. Wenn ein Feld nicht passt, erhöht die Zusammenfassung `omittedCount` und lässt Referenzen, Evidenzpfade oder Diagnosen weg. Sie behält Status und nächste Aktion, wenn diese noch passen.

`workflow --feature F-EXPORT --json` ohne `--summary` beendet sich mit `2` und verlangt beide Flags.

Illustrative Form, kein vollständiges Paket:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` kann `pending`, `stale`, `verified`, `ready` oder `blocked` sein. `blocked` bedeutet, dass der Workflow stehen geblieben ist, auch wenn ein erforderliches pack fehlt. Ein stale-Artefakt ist ein Review-Problem und kein Nachweis, dass die Zusammenfassung selbst nicht gelaufen ist.

## Wiederverwendbarer Prompt

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## Recipe-Geltungsbereich

`recipe resolve fetch-client` kann `axios` für ein kompatibles Client-template wählen. `recipe resolve relational-storage` kann `drizzle-orm` für ein kompatibles Server- oder Hybrid-template wählen und meldet weiterhin manuelle Datenbankarbeit. Keines der Ergebnisse bedeutet, dass jedes template dieses recipe unterstützt. Zeigen Sie die Vorschau mit `add <recipe> --dry-run` und lesen Sie die Ablehnungsgründe, bevor Sie etwas anwenden.

Weiter: [Deliverables prüfen](../deliverables/deliverables.de-DE.md).
