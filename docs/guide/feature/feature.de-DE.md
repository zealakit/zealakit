# Einer Funktion folgen

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [Einstieg](../../overview/overview.de-DE.md#install)

Dieser Walkthrough nutzt das Contact-Desk-Fixture in `tests/fixtures/product-factory/contact-desk`. Die veröffentlichte Funktions-ID ist `F-EXPORT`. Ihre Bezeichnung ist `Export contacts to CSV`. `F-SYNC` ist vorgeschlagen und bleibt außerhalb des Launch-Texts.

Das Fixture liefert das Briefing, `context.json`, das erwartete CSV, die Kurzanleitung und die Launch-Seite. Es ersetzt nicht die App, die Sie weiterhin implementieren. Ein frisches `vite-react`-Scaffold enthält weder die Export-Schaltfläche noch `contacts.csv`.

Halten Sie dieses Beispiel in einem Wegwerfverzeichnis. Richten Sie die Befehle nicht auf einen persönlichen Demo-Checkout.

## Das Beispiel vorbereiten

Installieren Sie die CLI wie unter [Start](../../overview/overview.de-DE.md#install) beschrieben. Das Contact-Desk-Fixture liegt im Zealakit-Repository. Ersetzen Sie `/path/to/zealakit` durch diesen Repository-Pfad. Dann:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` ist der Funktionsdatensatz. Lesen Sie `features` und verwenden Sie eine ID, die dort existiert. Die veröffentlichte ID dieses Fixtures ist `F-EXPORT`. Erfinden Sie keine ID.

Sie implementieren weiterhin die Kontaktliste und den CSV-Export in der App und bauen sie dann, damit `dist/index.html` existiert. Anleitung, Launch-Seite, Screenshot und Demo sind getrennte Ausgaben. Screenshot und Video brauchen eine echte Aufnahme, nachdem die UI läuft.

## Ein recipe auflösen

Aus dem erzeugten Projekt:

```bash
zealakit recipe resolve fetch-client --json
```

Bei `vite-react` wählt das geprüfte Ergebnis `axios`. `fetch-client` ist ein Intent, keine recipe-ID. Zeigen Sie das recipe in der Vorschau, bevor Sie es anwenden:

```bash
zealakit add axios --dry-run
```

Die geprüfte Vorschau fügt `src/lib/fetcher/index.ts` und `axios` in `package.json` hinzu. Sie installiert das Paket nicht.

`relational-storage` lehnt im selben `vite-react`-Projekt `drizzle-orm` ab, weil dieses recipe den Client-Scope nicht unterstützt. In einem `hono`-Projekt wählt `relational-storage` `drizzle-orm` und listet weiterhin einen manuellen Datenbankschritt. Dieser Pilot ist keine Unterstützung für jedes template.

Ein unbekannter Intent beendet sich mit `0` und setzt `chosenId` auf `null`. Lesen Sie `nextAction`, statt Exit `0` als Treffer zu behandeln.

## Artefakte prüfen und fortsetzen

Zeigen Sie das Inventar in der Vorschau und schreiben Sie es dann:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

Der Dry-Run gibt fünf Einträge aus und schreibt nichts: `app`, `guide`, `page`, `screenshot` und `demo`. Die Schreibform erstellt `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

Bevor diese Dateien existieren, ist jede Prüfung `pending` und der Befehl beendet sich mit `3`. Nachdem Ausgaben existieren, zeichnen Sie ein bestandenes deterministisches Artefakt mit `review --record-artifact <id>` auf. Ein Screenshot oder Video braucht außerdem Ihr `--approve-creative`, nachdem Sie es geprüft haben. Der Walkthrough unter [Deliverables prüfen](../deliverables/deliverables.de-DE.md) behandelt stale-Ergebnisse und fehlende Aufnahmen.

Fahren Sie mit der kompakten Zusammenfassung fort:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` und `--feature` sind gemeinsam erforderlich. Die Zusammenfassung nennt die nächste Aktion. Sie baut die App nicht neu und gibt kreative Dateien nicht frei.

Weiter: [mit einem AI-Agenten arbeiten](../agents/agents.de-DE.md).
