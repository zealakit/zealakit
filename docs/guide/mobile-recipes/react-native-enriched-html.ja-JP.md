# モバイル統合リファレンス: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Software Mansion の **`react-native-enriched-html`**（旧名 `react-native-enriched`）を `zealakit` の `react-native`（Expo）プロジェクトへ組み込む、任意で同梱しない参照 recipe です。

> **文書のみの参照:** `zealakit` と `@zealakit/rn-foundation` は、`react-native-enriched-html` を `package.json` の dependencies または peerDependencies に**追加しません**。

## 前提

- **New Architecture（Fabric）が有効:** `zealakit` の `react-native` template ですぐサポートされます（`react-native 0.88.2` / `Expo ~58`、`app.json` の `"newArchEnabled": true`）。`react-native-enriched-html` は RN `0.80+`（`1.0–1.1`）または RN `0.82+`（`1.2+`）が必要です。レガシーアーキテクチャはサポートされません。
- **Expo Development Build が必要（Expo Go は不可）:** カスタムのネイティブコードを含み、`npx expo run:ios` または `npx expo run:android` が必要です。

## インストールと再ビルド手順

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- **Expo CNG** では、生成された `ios/` と `android/` フォルダを commit しないままにします（Bare RN プロジェクトを明示的に保守している場合を除く）。package をアップグレードしたあと、`npx expo prebuild` を再実行し、dev client を再ビルドします。

## template の構成と境界（`templates/node/react-native`）

- **コンポーネントのカプセル化:** `EnrichedTextInput` と `EnrichedText` を `src/components/editor/` の内側に包みます（例: `src/components/editor/html-editor.tsx`）。そうすれば `src/app/features/<feature>/` の機能画面は `react-native-enriched-html` を直接 import しません。
- **スタイリング:** エディタのタイポグラフィ、色、枠を `@/theme` トークン（`StyleSheet.create`）に写すか、`nativewind` がインストールされていれば NativeWind クラスを使います。
- **HTML のサニタイズと貼り付けの正規化:** 信頼できない HTML は、`EnrichedText` で描画する前にサーバー側、または永続化の前にサニタイズします（Web では DOM サニタイズも適用します）。外部エディタからのリッチなクリップボード入力を受け付けるときは、貼り付けた HTML を正規化します。
- **ネイティブと WebView（`@zealakit/rn-foundation/webview`）:**
  - ネイティブのメモ、コメント、軽い CMS フィールドには `react-native-enriched-html` を使います。
  - 完全な web plugin、複雑なテーブル、または web CSS の一致が必要なときは、範囲を限った web canvas（`@zealakit/quill` など）とともに `@zealakit/rn-foundation/webview`（+ `./webview-bootstrap` / `./webview-client`）を使います。
- **`@zealakit/rn-foundation` との組み合わせ:** `./keyboard`（`useKeyboard({ enabled: isFocused })`）、`./overlay`（`useOverlayLayer`）、`./measure`（`collapsable={false}` 付きの `useMeasure<View>()`）、`./announcer`（`useAnnouncer()`）と組み合わせます。部品の合成の詳細は [`@zealakit/rn-foundation` ガイド](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) を参照してください。
