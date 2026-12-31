# Technische Spezifikation von Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** `1.0.0-beta.13`. Die Geschäftsergebnisse stehen in den [Geschäftsanforderungen](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md).

Zealakit ist dafür gebaut, einen AI-Coding-Agenten zu unterstützen. Der Agent liest die Projektfakten, zeigt eine Änderung in der Vorschau, wartet auf Ihre Freigabe, schreibt die Dateien und prüft das Ergebnis. Die CLI, das Host-plugin, der skill und der MCP-Server sind die Wege, über die dieser Agent dieselbe lokale Engine erreicht. Sie können die CLI auch selbst ausführen.

Diese Seite beschreibt, was der aktuelle Checkout kann. Der Walkthrough ist [Einer Funktion folgen](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.de-DE.md). Die Übergabe an den Agenten ist [Mit einem AI-Agenten arbeiten](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.de-DE.md).

## Wie der Agent unterstützt wird

| Oberfläche | Wer sie nutzt | Was sie dem Agenten gibt |
| --- | --- | --- |
| Host-plugin | Claude, Codex, DSH, Antigravity oder Grok | Eine lokale Installation, die den Host auf die Zealakit-CLI und den MCP-Server zeigt |
| Skill | Ein Agent außerhalb dieser Host-Liste oder ein Projekt, das den Router-skill braucht | Anweisungen in `.agents/skills/zealakit/` für Vorschau, Freigabe, create und check |
| MCP-Server | Ein Editor, der Tools aufrufen kann | 17 auf die Wurzel begrenzte Tools zum Planen, Erstellen, Hinzufügen und Prüfen |
| CLI | Der Agent oder Sie | Dieselben Befehle, einschließlich JSON-Ausgabe für den nächsten Schritt |

Das plugin bündelt weder templates, recipes noch das Zealakit-Binary. Es ruft den lokalen Befehl `zealakit` auf. Der Agent zeigt Schreibvorgänge weiterhin in der Vorschau, bittet um Freigabe und hält an, wenn ein pack fehlt. Sie geben weiterhin den Plan, den Screenshot und das Video frei.

## Packs installieren

`npm install --global zealakit` installiert die CLI. `zealakit setup` fragt nach Englisch oder Vietnamesisch, zeigt die bereits installierten packs und behält die packs, die Sie auswählen. Es installiert ein ausgewähltes pack, das fehlt, und entfernt ein abgewähltes pack, das setup installiert hat. Die pack-IDs sind `coding`, `uxui`, `multimedia` und `3d`. `zealakit setup --all` behält jedes pack. `zealakit setup --packs coding,uxui` behält diese Liste. `zealakit setup --packs none` entfernt jedes pack, das setup installiert hat.

## Das plugin installieren

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` zeigt, ob jeder unterstützte Host vorhanden ist. `plugin install <host>` installiert einen Host. `plugin install` ohne Host installiert jeden erkannten Host. Unterstützte Hosts sind `claude`, `codex`, `dsh`, `antigravity` und `grok`. Die Aliase `claude-code`, `deepseek` und `agy` wählen dieselben Hosts.

| Host | Was das installierte plugin verbindet |
| --- | --- |
| `claude` | Den MCP-Server, 10 `/zlk-*`-Befehle und dieselben Befehle ohne das Präfix `zlk-` |
| `codex` | Den MCP-Server, einen kurzen Zealakit-skill, die `/zlk-*`-Befehls-skills und dieselben Befehls-skills ohne das Präfix `zlk-` |
| `antigravity` | Die MCP-Konfiguration, einen kurzen Zealakit-skill und die bei der Installation kopierten `/zlk-*`-Befehls-skills |
| `dsh` | Den MCP-Client, der `zealakit mcp --root .` startet, und die 10 `/zlk-*`-Befehle |
| `grok` | Den MCP-Server und die bei der Installation kopierten `/zlk-*`-Befehle |

`--dry-run` gibt den Plan aus und ändert nichts. `--force` installiert ein bereits vorhandenes plugin erneut. `--profile <name>` wählt ein DSH-Profil. Ohne `--profile` verwendet die DSH-Installation jedes vorhandene Profil oder `web`, wenn kein Profil existiert. Ein unbekannter Host beendet sich mit `2`. Ein fehlender Host-Befehl oder eine fehlgeschlagene Host-Installation beendet sich mit `3`.

Claude- und Grok-plugins liefern keinen Zealakit-skill mit. Codex und Antigravity liefern einen kurzen Zealakit-skill mit, der dem Agenten sagt, die lokale CLI und den MCP-Server zu nutzen. Die DSH-Installation aktiviert diesen MCP-Client und registriert die 10 `/zlk-*`-Befehle. Der vollständige Router-skill kommt von `zealakit skill install`. DSH liest diesen skill aus dem Ordner `.agents/skills` des Projekts.

## Skill und MCP für andere Agenten

Installieren Sie für einen Agenten, der nicht auf der plugin-Liste steht, den Router-skill im Projekt:

```bash
zealakit skill install
```

Dieser Befehl schreibt `.agents/skills/zealakit/SKILL.md`, `reference.md` und `manifest.json`. Der skill sagt dem Agenten, vor dem Schreiben eine Vorschau zu zeigen, an der Freigabeschranke zu warten und ein fehlendes pack nicht zu installieren. Ein erstelltes Projekt erhält außerdem eigene Struktur-skills, etwa `project-structure`, `reactjs` und `solid` bei `vite-react`. Diese Scaffold-skills beschreiben, wohin Dateien nach `create` gehören. Sie sind vom Router-skill getrennt.

Ein Editor kann dieselbe Engine über MCP aufrufen:

```bash
zealakit mcp --root .
```

Der Server bleibt innerhalb von `--root`. Schreib-Tools brauchen ein `planToken` aus einer vorherigen Vorschau. `create` und `create_stack` brauchen außerdem `confirm: true`. `--read-only` deaktiviert Schreib-Tools. Details stehen in der [MCP-Anleitung](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md).

## Befehle, die der Agent oder Sie ausführen können

| Befehl | Was er tut | Was er schreibt |
| --- | --- | --- |
| `zealakit create` | Erstellt ein Projekt aus einem template | Projektdateien, nachdem Sie bestätigt oder `-y` übergeben haben |
| `zealakit recipe resolve <intent>` | Findet ein kompatibles recipe für einen Intent | Nichts |
| `zealakit add <recipe> --dry-run` | Zeigt die recipe-Änderung in der Vorschau | Nichts |
| `zealakit review --init-artifacts <id>` | Erstellt die Standardliste der Deliverables für eine Funktion | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | Führt die eingebauten Prüfungen für diese Funktion aus | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | Akzeptiert eine bestandene Prüfung für die aktuellen Dateien | Akzeptierte Evidenz und die Inventar-Digests |
| `zealakit workflow --summary --feature <id>` | Gibt den Status und die nächste Aktion aus | Nichts |

`zealakit add <recipe>` wendet das in der Vorschau gezeigte recipe an. `--dry-run` zusammen mit `--init-artifacts` listet die Standardpfade auf und schreibt nichts. `--summary` und `--feature` sind gemeinsam erforderlich. Der Agent soll `nextAction` folgen und nur die referenzierte Datei oder den referenzierten skill öffnen.

## Die Produktfakten speichern

Legen Sie die freigegebenen Fakten in `docs/product/context.json` ab. Zealakit liest diese Datei. Es erstellt die Datei nicht für Sie. Das Contact-Desk-Beispiel ist `tests/fixtures/product-factory/contact-desk/context.json`.

Die Datei folgt [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json):

| Feld                 | Regel                                      |
| -------------------- | ------------------------------------------ |
| `schemaVersion`      | `1`                                        |
| `productId`          | Erforderlicher Text, bis zu 64 Zeichen     |
| `audience`           | Erforderlicher Text, bis zu 512 Zeichen    |
| `brand.primaryColor` | `#RRGGBB`                                  |
| `brand.voice`        | Erforderlicher Text, bis zu 512 Zeichen    |
| `terminology`        | Bis zu 32 Paare aus Begriff und Definition |
| `features`           | 1 bis 100 Funktionen mit eindeutigen IDs   |

Jede Funktion hat `id`, `label`, `status` und `acceptance`. `status` ist `proposed` oder `released`. Verwenden Sie eine stabile ID wie `F-EXPORT`. Die Datei muss innerhalb des Projekts bleiben und höchstens 256 KiB groß sein.

Ein Befehl, der diese Datei braucht, beendet sich mit `3`, wenn die Datei fehlt, unlesbar oder ungültig ist oder die angeforderte Funktions-ID nicht enthält. `zealakit workflow` ohne `--summary` läuft weiterhin, wenn die Datei fehlt.

## Ein recipe wählen

Führen Sie dies in einem Projekt aus, das `zealakit.json` hat:

```bash
zealakit recipe resolve fetch-client --json
```

Bei `vite-react` wählt das geprüfte Ergebnis `axios` und sagt Ihnen, es in der Vorschau zu zeigen:

```bash
zealakit add axios --dry-run
```

`fetch-client` ist ein Intent, keine recipe-ID. Beim selben `vite-react`-Projekt lehnt `relational-storage` `drizzle-orm` ab, weil dieses recipe ein Client-template nicht unterstützt. Resolve installiert oder wendet das recipe nicht an. Ein passendes recipe setzt `chosenId`. Mehrere Treffer lassen `chosenId` als `null`, bis Sie eines wählen. Ein unbekannter Intent beendet sich mit `0` und setzt `chosenId` auf `null`, lesen Sie deshalb `nextAction`. Ein Ordner ohne gültige `zealakit.json` beendet sich mit `3`.

Ein gefundenes recipe bleibt `pending`. Resolve markiert es nicht als verified.

## Die Deliverables prüfen

Das Projekt braucht `docs/product/context.json` und eine Funktions-ID aus dieser Datei.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Die Standardliste für eine Funktion ist:

| ID           | Art          | Pfad                      | Hängt ab von   |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init behält ein Inventar, das bereits existiert. Wenn dieses Inventar keinen Eintrag für die angeforderte Funktion hat, beendet sich init mit `3` und schreibt nichts. Dry-run verwendet dieselbe Prüfung. Das Inventar folgt [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) und kann auch einen `scene`-Eintrag halten.

`--check-artifacts` schreibt das aktuelle Prüfergebnis und beendet sich mit `3`, solange eine Prüfung nicht `pass` ist. Fehlende Dateien bleiben `pending`.

| Art             | Eingebaute Prüfung                                                             |
| --------------- | ------------------------------------------------------------------------------ |
| `app`           | Die Einstiegsdatei ist lesbar und ihre lokalen Bundle-Dateien existieren       |
| `guide`, `page` | Die Datei enthält die genaue veröffentlichte Funktionsbezeichnung              |
| `screenshot`    | Die Datei ist ein PNG, das dekodiert werden kann                               |
| `video`         | Die Datei ist ein WebM, das dekodiert werden kann und 5 bis 30 Sekunden dauert |
| `scene`         | Die Scene-Datei besteht die Scene-Spezifikation und die Asset-Budgets          |

Screenshot- und Video-Prüfungen brauchen FFmpeg und ffprobe. Ohne diese Werkzeuge bleibt die Medienprüfung `pending`. Zealakit vergleicht das exportierte CSV nicht. Sie vergleichen diese Datei selbst.

Akzeptieren Sie ein bestandenes Ergebnis erst, wenn die Prüfung zu den aktuellen Dateien passt:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide` und `page` verwenden `--record-artifact` ohne `--approve-creative`. Screenshot, Video und Scene brauchen `--approve-creative`, nachdem Sie die Datei geprüft haben. Der Agent muss Sie fragen, bevor dieses Flag verwendet wird. Das Aufzeichnen vor einer bestandenen Prüfung beendet sich mit `3` und `Current evidence is missing, stale or incomplete.`

| Status | Bedeutung |
| --- | --- |
| `pending` | Die Ausgabe fehlt oder wurde noch nicht akzeptiert |
| `stale` | Eine Eingabe hat sich nach der Annahme geändert, einschließlich Funktionsbezeichnung, Markenfeldern, Art, Pfad oder einer Abhängigkeit |
| `review-required` | Die Ausgabedatei hat sich nach der Annahme geändert |
| `verified` | Die aktuellen Dateien entsprechen der akzeptierten Prüfung |

Zealakit behält eine bearbeitete Datei. Es baut die App nicht neu, schreibt die Anleitung nicht und erfasst Screenshot oder Demo nicht.

## Mit einer kurzen Zusammenfassung fortsetzen

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Die Zusammenfassung folgt [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). Sie meldet `status`, `nextAction`, lokale `refs` und vorhandene Evidenzdateien. Ohne `--json` gibt sie den Status, die erste Referenz und die nächste Aktion aus. Das ist die Übergabe, die der Agent liest, bevor er ein größeres Paket lädt.

| Status     | Bedeutung                                                                   |
| ---------- | --------------------------------------------------------------------------- |
| `blocked`  | Der Kontext fehlt oder ist ungültig, oder der Workflow ist stehen geblieben |
| `stale`    | Ein Deliverable ist `stale` oder `review-required`                          |
| `pending`  | Ein Deliverable braucht noch Arbeit oder Annahme                            |
| `verified` | Jedes Deliverable dieser Funktion ist verified                              |
| `ready`    | Diese Funktion hat noch keine Deliverable-Einträge                          |

Eine fehlende `docs/product/context.json` liefert `blocked` und beendet sich mit `3`. Eine pending-Zusammenfassung kann sich mit `0` beenden. Das JSON bleibt innerhalb von 4096 UTF-8-Bytes, einschließlich des abschließenden Zeilenumbruchs. Wenn die Zusammenfassung eine Referenz weglassen muss, erhöht sie `omittedCount`. Die Zusammenfassung erstellt keine Dateien, baut die App nicht neu und gibt Screenshot oder Video nicht frei.

## Eine Funktion durcharbeiten

1. Verbinden Sie den Agenten mit einem plugin, dem skill oder MCP.
2. Erstellen oder öffnen Sie das Projekt und schreiben Sie dann `docs/product/context.json` mit der freigegebenen Funktion.
3. Führen Sie `zealakit workflow --summary --feature F-EXPORT --json` aus und folgen Sie `nextAction`.
4. Zeigen Sie die Deliverable-Liste in der Vorschau und erstellen Sie sie mit `review --init-artifacts`.
5. Bauen Sie die App, schreiben Sie die Anleitung und die Launch-Seite und erfassen Sie Screenshot und Demo.
6. Führen Sie `review --check-artifacts --feature F-EXPORT` aus und zeichnen Sie dann jedes bestandene Deliverable auf.
7. Vergleichen Sie das exportierte CSV selbst mit den erwarteten Kontakten.
8. Prüfen und zeichnen Sie nach einer Umbenennung oder einer Dateiänderung die betroffenen Deliverables erneut.

## Aktuelle Grenzen

Zealakit unterstützt den Coding-Agenten mit einer Projektstruktur, freigegebenen Fakten, einem kurzen nächsten Schritt und Offline-Prüfungen. Der Agent oder Sie implementieren weiterhin das Produkt, erfassen die Medien, geben kreative Dateien frei und veröffentlichen das Ergebnis. Zealakit hostet kein Modell und veröffentlicht das Produkt nicht.
