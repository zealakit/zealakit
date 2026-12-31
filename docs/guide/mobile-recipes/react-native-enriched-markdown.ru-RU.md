# Справочник мобильной интеграции: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Необязательный справочный recipe, который не входит в комплект, для интеграции **`react-native-enriched-markdown`** от Software Mansion в проект `zealakit` `react-native` (Expo) для нативной отрисовки CommonMark / GFM, стриминга AI/LLM, подсветки синтаксиса кода (tree-sitter) и математики LaTeX (RaTeX) без WebView.

> **Справка только в документации:** `zealakit` и `@zealakit/rn-foundation` **не** добавляют `react-native-enriched-markdown` в зависимости `package.json` или peerDependencies.

## Предварительные требования

- **Включена New Architecture (Fabric):** Поддерживается сразу на template `react-native` у `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` в `app.json`, Android `minSdk 24+`). Устаревшая архитектура не поддерживается.
- **Нужен Expo Development Build (без Expo Go):** Включает нативные модули и требует пользовательский Development Build (`npx expo run:ios` / `npx expo run:android`).

## Установка, настройка функций и шаги пересборки

```bash
npx expo install react-native-enriched-markdown
```

Если включаете необязательные нативные функции (например, подсветку синтаксиса кода или математику LaTeX), настройте блок `"enriched-markdown"` в **`package.json` workspace мобильного приложения** (не в корневом `package.json` monorepo в full-stack monorepo):

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

Затем выполните чистый нативный prebuild и пересоберите нативный dev client:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- Любое изменение параметров `"enriched-markdown"` в `package.json` требует повторного запуска `npx expo prebuild --clean` (или `cd ios && pod install` в bare-проектах) и пересборки нативного dev client.
- При **Expo CNG** оставляйте сгенерированные папки `ios/` и `android/` незакоммиченными, если вы явно не поддерживаете проект Bare RN.

## Макет template и границы (`templates/node/react-native`)

- **Инкапсуляция компонентов:** Оберните `react-native-enriched-markdown` внутри `src/components/markdown/` (например, `src/components/markdown/markdown-view.tsx`), чтобы экраны функций в `src/app/features/<feature>/` никогда не импортировали сырые примитивы библиотеки напрямую.
- **Стили:** Сопоставьте заголовки, блоки кода, ссылки и отступы с токенами `@/theme` (`StyleSheet.create`) или классами NativeWind, если установлен `nativewind`.
- **Безопасность ссылок и содержимого:** Всегда проверяйте и разрешайте схемы URL (`https:` / `mailto:`) внутри `onLinkPress`, прежде чем вызывать `Linking.openURL(url)` для недоверенных ссылок Markdown от пользователя или LLM.
- **Native против WebView (`@zealakit/rn-foundation/webview`):**
  - Используйте `react-native-enriched-markdown` для документации, баз знаний и стриминговых ответов AI, где важны нативная производительность прокрутки и нулевой холодный старт WebView.
  - Используйте `@zealakit/rn-foundation/webview` для произвольных полностраничных HTML/JS-виджетов или интерактивных web-встраиваний.
- **Сочетание с `@zealakit/rn-foundation`:** Компонуйте с `./viewport` (`useViewportClass()`) для макета iPad Split View, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`) и debounce `./announcer` (`delayMs`) во время стриминговых обновлений. Подробности композиции примитивов см. в [руководстве `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md).
