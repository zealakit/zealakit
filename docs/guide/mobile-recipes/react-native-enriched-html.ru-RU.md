# Справочник мобильной интеграции: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Необязательный справочный recipe, который не входит в комплект, для интеграции **`react-native-enriched-html`** от Software Mansion (ранее `react-native-enriched`) в проект `zealakit` `react-native` (Expo).

> **Справка только в документации:** `zealakit` и `@zealakit/rn-foundation` **не** добавляют `react-native-enriched-html` в зависимости `package.json` или peerDependencies.

## Предварительные требования

- **Включена New Architecture (Fabric):** Поддерживается сразу на template `react-native` у `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` в `app.json`). `react-native-enriched-html` требует RN `0.80+` (`1.0–1.1`) или RN `0.82+` (`1.2+`); устаревшая архитектура не поддерживается.
- **Нужен Expo Development Build (без Expo Go):** Включает пользовательский нативный код и требует `npx expo run:ios` или `npx expo run:android`.

## Шаги установки и пересборки

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- При **Expo CNG** оставляйте сгенерированные папки `ios/` и `android/` незакоммиченными (если вы явно не поддерживаете проект Bare RN). Снова выполните `npx expo prebuild` и пересоберите dev client после обновления пакета.

## Макет template и границы (`templates/node/react-native`)

- **Инкапсуляция компонентов:** Оберните `EnrichedTextInput` и `EnrichedText` внутри `src/components/editor/` (например, `src/components/editor/html-editor.tsx`), чтобы экраны функций в `src/app/features/<feature>/` никогда не импортировали `react-native-enriched-html` напрямую.
- **Стили:** Сопоставьте типографику, цвета и границы редактора с токенами `@/theme` (`StyleSheet.create`) или классами NativeWind, если установлен `nativewind`.
- **Санитизация HTML и нормализация вставки:** Санитизируйте недоверенный HTML на сервере или до сохранения (и применяйте санитизацию DOM на Web) перед отрисовкой в `EnrichedText`; нормализуйте вставленный HTML из внешних редакторов, когда принимаете rich-ввод из буфера обмена.
- **Native против WebView (`@zealakit/rn-foundation/webview`):**
  - Используйте `react-native-enriched-html` для нативных заметок, комментариев и лёгких полей CMS.
  - Используйте `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) с ограниченным web-холстом (например, `@zealakit/quill`), когда нужны полные web-плагины, сложные таблицы или паритет web CSS.
- **Сочетание с `@zealakit/rn-foundation`:** Компонуйте с `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` с `collapsable={false}`) и `./announcer` (`useAnnouncer()`). Подробности композиции примитивов см. в [руководстве `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md).
