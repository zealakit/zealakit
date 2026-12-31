# Mobile-Integrationsreferenz: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Optionales, nicht gebündeltes Referenz-recipe zur Integration von Software Mansions **`react-native-enriched-html`** (früher `react-native-enriched`) in ein `zealakit`-`react-native`-(Expo)-Projekt.

> **Nur-Dokumentationsreferenz:** `zealakit` und `@zealakit/rn-foundation` fügen `react-native-enriched-html` **nicht** zu den `package.json`-dependencies oder peerDependencies hinzu.

## Voraussetzungen

- **New Architecture (Fabric) aktiviert:** Sofort unterstützt auf dem `react-native`-template von `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` in `app.json`). `react-native-enriched-html` erfordert RN `0.80+` (`1.0–1.1`) oder RN `0.82+` (`1.2+`); die Legacy-Architektur wird nicht unterstützt.
- **Expo Development Build erforderlich (kein Expo Go):** Enthält eigenen nativen Code und erfordert `npx expo run:ios` oder `npx expo run:android`.

## Installations- & Rebuild-Schritte

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- Unter **Expo CNG** lassen Sie die erzeugten Ordner `ios/` und `android/` uncommitted (außer Sie pflegen ausdrücklich ein Bare-RN-Projekt). Führen Sie `npx expo prebuild` erneut aus und bauen Sie Ihren Dev-Client nach einem Paket-Upgrade neu.

## Template-Layout & Grenzen (`templates/node/react-native`)

- **Komponenten-Kapselung:** Kapseln Sie `EnrichedTextInput` und `EnrichedText` in `src/components/editor/` (z. B. `src/components/editor/html-editor.tsx`), damit Feature-Bildschirme in `src/app/features/<feature>/` `react-native-enriched-html` nie direkt importieren.
- **Styling:** Bilden Sie Editor-Typografie, Farben und Rahmen auf `@/theme`-Tokens (`StyleSheet.create`) oder NativeWind-Klassen ab, wenn `nativewind` installiert ist.
- **HTML-Sanitisierung & Einfüge-Normalisierung:** Sanitisieren Sie nicht vertrauenswürdiges HTML serverseitig oder vor der Persistenz (und wenden Sie DOM-Sanitisierung im Web an), bevor Sie es in `EnrichedText` rendern; normalisieren Sie eingefügtes HTML aus externen Editoren, wenn Sie reichen Zwischenablage-Inhalt annehmen.
- **Nativ vs. WebView (`@zealakit/rn-foundation/webview`):**
  - Nutzen Sie `react-native-enriched-html` für native Notizen, Kommentare und leichte CMS-Felder.
  - Nutzen Sie `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) mit einem begrenzten Web-Canvas (etwa `@zealakit/quill`), wenn volle Web-plugins, komplexe Tabellen oder Web-CSS-Parität erforderlich sind.
- **Paarung mit `@zealakit/rn-foundation`:** Kombinieren Sie mit `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` mit `collapsable={false}`) und `./announcer` (`useAnnouncer()`). Details zur Primitiv-Komposition stehen in [der Anleitung zu `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md).
