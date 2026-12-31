# AI エージェントと作業する

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [機能の手順](../feature/feature.ja-JP.md)

[はじめに](../../overview/overview.ja-JP.md#install) のとおり、先に CLI をインストールします。エージェントにはプロジェクトパス、機能 id、次のコマンドを渡します。短い引き継ぎでは足りないときだけ、リポジトリ全体を貼ります。要約が blocked であるか、必要な参照を落としているときだけ、完全な workflow パケットを求めます。

## AI plugin として使う

Claude、Codex、DSH、Antigravity、Grok は plugin を使います:

```bash
zealakit plugin install claude
zealakit plugin install
```

その一覧にないエージェントでは、プロジェクトフォルダに skill をインストールします:

```bash
zealakit skill install
```

`zealakit plugin install` のあと、Claude、Codex、DSH、Antigravity、Grok は `/zlk-*` ステージコマンドを実行できます。同じ行に依頼を付けます。次から始められます:

```text
/zlk-analyze Write the product facts for a todo app
```

| コマンド | エージェントがすること |
| --- | --- |
| `/zlk-analyze` | `docs/product/` の下に発見とビジネス分析を書く |
| `/zlk-plan` | 段階的な計画を書き、あなたの承認のために止まる |
| `/zlk-uxui` | テキストの UX/UI 仕様を書く。`@zealakit/zlk-pack-uxui` が必要 |
| `/zlk-code` | コード変更をプレビューし、承認を待ち、それから書き、確認する。エージェントは `@zealakit/zlk-pack-coding` を使う前に尋ねる |
| `/zlk-create-image` | 画像仕様とアセット計画を用意する。`@zealakit/zlk-pack-multimedia` が必要 |
| `/zlk-create-video` | 動画のストーリーボードを用意する。`@zealakit/zlk-pack-multimedia` が必要 |
| `/zlk-create-audio` | 音声のキューシートを用意する。`@zealakit/zlk-pack-multimedia` が必要 |
| `/zlk-3d` | 承認済みの分析と計画から 3D モデルを作る。既存の 3D plugin、skill、またはツールがあるときはそれを使う。何もないときだけ Sculta を提案する |
| `/zlk-review` | レビューレポートを書く |
| `/zlk-workflow` | 1 つの共有分析から、選ばれたステージを実行する |

> Claude と Codex 向けの注記: Claude は `/zealakit:analyze` を使い、古い名前 `/zealakit:zlk-analyze` も残します。Codex は `$zlk-analyze` と `$analyze` を使います。Codex が plugin 名を使う場合は、`$zealakit:zlk-analyze` または `$zealakit:analyze` と入力します。コマンドがないときは、新しいエージェントセッションを始めてください。

製品の決定、計画の承認、スクリーンショットまたは動画の確認は、引き続きあなたが行います。

## 短い要約

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Contact Desk の確認済み JSON 要約は、末尾の改行を含めて 4096 バイトの予算内に収まりました。実装はシリアライズした要約を 4096 UTF-8 バイトに制限します。フィールドが収まらないとき、要約は `omittedCount` を増やし、参照、証跡パス、または診断を落とします。状態と次の行動がまだ収まるときは、それらを残します。

`--summary` なしの `workflow --feature F-EXPORT --json` は `2` で終了し、両方のフラグを求めます。

説明用の形であり、完全なパケットではありません:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` は `pending`、`stale`、`verified`、`ready`、または `blocked` です。`blocked` はワークフローが止まったことを意味し、必要な pack がないときも含みます。stale の成果物はレビュー上の問題であり、要約自体の実行失敗の証拠ではありません。

## 再利用できるプロンプト

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## recipe の範囲

`recipe resolve fetch-client` は、互換なクライアント template 向けに `axios` を選べます。`recipe resolve relational-storage` は、互換なサーバーまたは hybrid template 向けに `drizzle-orm` を選べ、手動のデータベース作業も報告します。どちらの結果も、すべての template がその recipe をサポートすることを意味しません。`add <recipe> --dry-run` でプレビューし、何かを適用する前に却下理由を読んでください。

次: [成果物を確認する](../deliverables/deliverables.ja-JP.md)。
