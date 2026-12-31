# モバイル統合リファレンス: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Software Mansion の **`react-native-enriched-markdown`** を `zealakit` の `react-native`（Expo）プロジェクトへ組み込み、WebView なしでネイティブの CommonMark / GFM 描画、AI/LLM ストリーミング、コードのシンタックスハイライト（tree-sitter）、LaTeX 数式（RaTeX）を行う、任意で同梱しない参照 recipe です。

> **文書のみの参照:** `zealakit` と `@zealakit/rn-foundation` は、`react-native-enriched-markdown` を `package.json` の dependencies または peerDependencies に**追加しません**。

## 前提

- **New Architecture（Fabric）が有効:** `zealakit` の `react-native` template ですぐサポートされます（`react-native 0.88.2` / `Expo ~58`、`app.json` の `"newArchEnabled": true`、Android `minSdk 24+`）。レガシーアーキテクチャはサポートされません。
- **Expo Development Build が必要（Expo Go は不可）:** ネイティブモジュールを含み、カスタムの Development Build（`npx expo run:ios` / `npx expo run:android`）が必要です。

## インストール、機能設定、再ビルド手順

```bash
npx expo install react-native-enriched-markdown
```

任意のネイティブ機能（コードのシンタックスハイライトや LaTeX 数式など）を有効にするときは、**モバイルアプリ workspace の `package.json`** にある `"enriched-markdown"` ブロックを設定します（フルスタックモノレポのルート `package.json` ではありません）:

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

そのあと、クリーンなネイティブ prebuild を実行し、ネイティブの dev client を再ビルドします:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- `package.json` の `"enriched-markdown"` オプションを変えたら、`npx expo prebuild --clean` を再実行し（bare プロジェクトでは `cd ios && pod install`）、ネイティブの dev client を再ビルドする必要があります。
- **Expo CNG** では、Bare RN プロジェクトを明示的に保守している場合を除き、生成された `ios/` と `android/` フォルダを commit しないままにします。

## template の構成と境界（`templates/node/react-native`）

- **コンポーネントのカプセル化:** `react-native-enriched-markdown` を `src/components/markdown/` の内側に包みます（例: `src/components/markdown/markdown-view.tsx`）。そうすれば `src/app/features/<feature>/` の機能画面は、生のライブラリ部品を直接 import しません。
- **スタイリング:** 見出し、コードブロック、リンク、余白を `@/theme` トークン（`StyleSheet.create`）に写すか、`nativewind` がインストールされていれば NativeWind クラスを使います。
- **リンクと内容の安全性:** 信頼できないユーザーまたは LLM が生成した Markdown リンクで `Linking.openURL(url)` を呼ぶ前に、必ず `onLinkPress` 内で URL スキーム（`https:` / `mailto:`）を検証し、許可リストに照らします。
- **ネイティブと WebView（`@zealakit/rn-foundation/webview`）:**
  - ネイティブのスクロール性能と WebView のコールドスタートなしが重要な、文書、ナレッジベース、ストリーミング AI 応答には `react-native-enriched-markdown` を使います。
  - 任意のフルページ HTML/JS ウィジェットや対話的な web 埋め込みには `@zealakit/rn-foundation/webview` を使います。
- **`@zealakit/rn-foundation` との組み合わせ:** iPad Split View のレイアウトには `./viewport`（`useViewportClass()`）、`./overlay`（`useOverlayLayer`）、`./keyboard`（`useKeyboard({ enabled: isFocused })`）、ストリーミング更新中はデバウンスした `./announcer`（`delayMs`）と組み合わせます。部品の合成の詳細は [`@zealakit/rn-foundation` ガイド](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) を参照してください。
