# Deliverables prüfen

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [Agent-Übergabe](../agents/agents.de-DE.md)

Erzeugte Dateien sind keine geprüfte Evidenz. Eine Prüfung schreibt `docs/product/evidence/<id>.json`. Die Annahme schreibt `docs/product/evidence/<id>.accepted.json` und aktualisiert die Digests in `docs/product/artifacts.json`.

## Initialisieren und prüfen

Das Projekt braucht `docs/product/context.json` und eine Funktions-ID aus dieser Datei.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run gibt das Inventar aus und schreibt nichts. Die Schreibform erstellt `docs/product/artifacts.json`, wenn sie fehlt. Wenn das Inventar bereits existiert und die Funktion nicht abdeckt, beendet sich die Initialisierung mit `3` und `Artifact inventory does not include feature <id>.` und schreibt nichts.

`--check-artifacts` schreibt die aktuelle technische Evidenz. Fehlende Ausgaben bleiben `pending`. Der Befehl beendet sich mit `3`, solange eine Prüfung nicht `pass` ist.

## Annehmen, stale-Ergebnisse und kreatives Review

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

Zeichnen Sie erst auf, nachdem die passende Prüfung für die aktuellen Bytes bestanden ist. Das Aufzeichnen von `app` vor einer bestandenen Prüfung beendet sich mit `3` und `Current evidence is missing, stale or incomplete.`

Ein akzeptiertes Artefakt wird `stale`, wenn sich seine Eingaben ändern, einschließlich `kind`, `path`, Funktionseingaben oder eines Upstream-Digests. Es wird `review-required`, wenn sich die Ausgabebytes ändern. Führen Sie die Prüfung erneut aus, prüfen Sie die neue Ausgabe und zeichnen Sie erneut auf.

Screenshot-, Video- und Scene-Artefakte brauchen eine menschliche Entscheidung:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

Lassen Sie einen Agenten `--approve-creative` nicht hinzufügen. Prüfen Sie zuerst das Bild oder die Aufnahme. Die CLI-Status sind `pending`, `stale`, `review-required` und `verified`. Es gibt keinen eigenen Status pending-review.

## Fehlender Screenshot, fehlendes Video oder fehlendes CSV

| Fehlende Ausgabe | Was zu tun ist |
| --- | --- |
| `dist/index.html` | Die App bauen, dann `app` erneut prüfen |
| Anleitung oder Launch-Seite | Die veröffentlichte Funktionsbezeichnung in diese Datei schreiben, dann erneut prüfen |
| `docs/launch/export.png` | Die echte UI aufnehmen und dieses PNG speichern, dann `screenshot` prüfen |
| `docs/launch/export.webm` | Einen 5–30 Sekunden langen Clip des Exports aufnehmen, dann `demo` prüfen |
| CSV | Den App-Export ausführen und die heruntergeladene Datei mit den erwarteten Kontakten vergleichen, einschließlich des Namens mit Akzent und des Kommas im Firmennamen |

Eine pending-Prüfung ist die nächste Aktion. Sie ist kein bestandenes Review.

Weiter: [Fehler beheben](../troubleshoot/troubleshoot.de-DE.md).
