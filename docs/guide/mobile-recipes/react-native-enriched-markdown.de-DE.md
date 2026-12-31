# Mobile-Integrationsreferenz: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Optionales, nicht gebündeltes Referenz-recipe zur Integration von Software Mansions **`react-native-enriched-markdown`** in ein `zealakit`-`react-native`-(Expo)-Projekt für natives CommonMark-/GFM-Rendering, AI-/LLM-Streaming, Code-Syntaxhervorhebung (tree-sitter) und LaTeX-Mathematik (RaTeX) ohne WebView.

> **Nur-Dokumentationsreferenz:** `zealakit` und `@zealakit/rn-foundation` fügen `react-native-enriched-markdown` **nicht** zu den `package.json`-dependencies oder peerDependencies hinzu.

## Voraussetzungen

- **New Architecture (Fabric) aktiviert:** Sofort unterstützt auf dem `react-native`-template von `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` in `app.json`, Android `minSdk 24+`). Die Legacy-Architektur wird nicht unterstützt.
- **Expo Development Build erforderlich (kein Expo Go):** Enthält native Module und erfordert einen eigenen Development Build (`npx expo run:ios` / `npx expo run:android`).

## Installation, Feature-Konfiguration & Rebuild-Schritte

```bash
npx expo install react-native-enriched-markdown
```

Wenn Sie optionale native Features aktivieren (etwa Code-Syntaxhervorhebung oder LaTeX-Mathematik), konfigurieren Sie den Block `"enriched-markdown"` in der **`package.json` des Mobile-App-Workspaces** (nicht die Monorepo-Stamm-`package.json` in Full-Stack-Monorepos):

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

Führen Sie dann einen sauberen nativen Prebuild aus und bauen Sie Ihren nativen Dev-Client neu:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- Jede Änderung an den Optionen `"enriched-markdown"` in `package.json` erfordert ein erneutes `npx expo prebuild --clean` (oder `cd ios && pod install` in Bare-Projekten) und das Neubauen des nativen Dev-Clients.
- Unter **Expo CNG** lassen Sie die erzeugten Ordner `ios/` und `android/` uncommitted, außer Sie pflegen ausdrücklich ein Bare-RN-Projekt.

## Template-Layout & Grenzen (`templates/node/react-native`)

- **Komponenten-Kapselung:** Kapseln Sie `react-native-enriched-markdown` in `src/components/markdown/` (z. B. `src/components/markdown/markdown-view.tsx`), damit Feature-Bildschirme in `src/app/features/<feature>/` nie rohe Bibliotheksprimitive direkt importieren.
- **Styling:** Bilden Sie Überschriften, Codeblöcke, Links und Abstände auf `@/theme`-Tokens (`StyleSheet.create`) oder NativeWind-Klassen ab, wenn `nativewind` installiert ist.
- **Link- & Inhaltssicherheit:** Validieren und erlauben Sie URL-Schemata (`https:` / `mailto:`) immer innerhalb von `onLinkPress`, bevor Sie `Linking.openURL(url)` bei nicht vertrauenswürdigen Benutzer- oder LLM-erzeugten Markdown-Links aufrufen.
- **Nativ vs. WebView (`@zealakit/rn-foundation/webview`):**
  - Nutzen Sie `react-native-enriched-markdown` für Dokumentation, Wissensbasen und gestreamte AI-Antworten, bei denen native Scroll-Leistung und null WebView-Kaltstart zählen.
  - Nutzen Sie `@zealakit/rn-foundation/webview` für beliebige Full-Page-HTML-/JS-Widgets oder interaktive Web-Einbettungen.
- **Paarung mit `@zealakit/rn-foundation`:** Kombinieren Sie mit `./viewport` (`useViewportClass()`) für das iPad-Split-View-Layout, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`) und entprelltem `./announcer` (`delayMs`) während Streaming-Updates. Details zur Primitiv-Komposition stehen in [der Anleitung zu `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md).
