# Zealakit-Geschäftsanforderungen

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**Checkout:** unveröffentlichtes `1.0.0-beta.13`. Die Agent-Oberflächen und Befehle stehen in der [technischen Spezifikation](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md).

## Für wen das ist

Sie bauen ein kleines Produkt mit einem AI-Coding-Agenten. Der Agent soll dieselben Projektfakten, dieselbe Dateistruktur und eine klare Liste dessen wiederverwenden, was noch Ihre Prüfung braucht.

## Das Problem

Produktfakten werden in jeder Sitzung wiederholt. App, Anleitung und Demo können nach einer Umbenennung auseinanderlaufen. Eine spätere Sitzung muss dann erneut herausfinden, was bereits entschieden war und was noch offen ist.

## Wobei Zealakit hilft

Zealakit unterstützt den Coding-Agenten. Ein plugin, ein skill oder eine MCP-Verbindung lässt den Agenten eine Änderung in der Vorschau zeigen, auf Ihre Freigabe warten, das Projekt schreiben und das Ergebnis prüfen. Die freigegebenen Produktfakten und Prüfprotokolle bleiben im Projekt, sodass eine spätere Sitzung fragen kann, was als Nächstes zu tun ist.

Sie entscheiden weiterhin über das Produkt, prüfen Screenshots und Videos und geben ein Release frei. Zealakit veröffentlicht das Produkt nicht und wählt kein Modell für Sie.

## Beispiel

Ein Freelancer braucht eine lokale Kontaktliste. Sie geben eine Funktion frei: `Export contacts to CSV`. Cloud-Sync bleibt vorgeschlagen und damit außerhalb der Launch-Seite und der Anleitung.

Sie starten vom Vite-React-template, fügen den Export hinzu und behalten eine Markenfarbe und eine Markenstimme. Danach bereiten Sie eine kurze Anleitung, eine Launch-Seite, einen echten Screenshot und eine kurze Demo vor. Eine spätere Sitzung liest dieselben Dateien und zeigt den nächsten unerledigten Schritt. Wenn Sie die Export-Funktion umbenennen, werden die zugehörigen Ausgaben zur Prüfung markiert.

Der geprüfte Walkthrough ist [Einer Funktion folgen](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.de-DE.md).

## Woran Sie erkennen, dass es funktioniert hat

| ID | Sie können | Eine bestandene Prüfung zeigt |
| --- | --- | --- |
| B1 | Bei einem frischen Lauf dieselbe Projektstruktur erhalten | Zwei saubere Creates planen dieselben Pfade und Abhängigkeiten. Erneutes Hinzufügen desselben recipe behält eine manuelle Änderung. |
| B2 | Zielgruppe, Begriffe, Funktionen und Marke einmal schreiben | Ein anderer Ordner mit anderen Fakten bleibt getrennt. Eine neue Sitzung kann eine Funktion aus den lokalen Dateien wieder öffnen. |
| B3 | Nach einer Fähigkeit fragen und sehen, warum ein recipe passt | Ein einfaches recipe und ein geführtes recipe zeigen die Übereinstimmung, die abgelehnte Wahl und den verbleibenden manuellen Schritt. |
| B4 | Ein funktionierendes Beispiel fertigstellen | Die Beispiel-App baut, und das exportierte CSV entspricht den erwarteten Kontakten. |
| B5 | Anleitung, Seite, Screenshot und Demo auf demselben Funktionsnamen halten | Jede Ausgabe verwendet den veröffentlichten Funktionsnamen. Das Umbenennen dieser Funktion markiert die betroffenen Ausgaben. |
| B6 | Einen kurzen Status und den nächsten Schritt sehen | Die Zusammenfassung bleibt innerhalb ihrer Größengrenze. Ein unerledigter Punkt nennt den Blocker oder die nächste Aktion. |
| B7 | Die aktuelle Installation und den Workflow funktionsfähig halten | Core- und pack-Installationen bestehen weiterhin, und ein Bericht kann bestandene, fehlgeschlagene und ausstehende Prüfungen trennen. |

Diese Zeilen sind die zu prüfenden Ergebnisse. Sie sind kein Nachweis, dass beta.13 die Release-Abnahme bereits bestanden hat.

## Was außerhalb von Zealakit bleibt

Sie geben das Produktversprechen und die kreativen Dateien frei. Der Coding-Agent oder Sie implementieren die App und erfassen Screenshot und Demo. Der Vergleich des exportierten CSV mit den erwarteten Kontakten ist eine manuelle Prüfung. Veröffentlichung, Planung und Model-Hosting bleiben bei Ihnen oder dem Werkzeug, das den Agenten ausführt.
