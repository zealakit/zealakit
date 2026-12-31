# 成果物を確認する

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [エージェントへの引き継ぎ](../agents/agents.ja-JP.md)

生成されたファイルは、まだレビュー済みの証跡ではありません。確認は `docs/product/evidence/<id>.json` を書きます。受け入れは `docs/product/evidence/<id>.accepted.json` を書き、`docs/product/artifacts.json` のダイジェストを更新します。

## 初期化して確認する

プロジェクトには `docs/product/context.json` と、そのファイルにある機能 id が必要です。

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run は inventory を表示し、何も書きません。書き込み形式は、ファイルがないときに `docs/product/artifacts.json` を作ります。inventory がすでに存在し、機能をカバーしていないとき、初期化は `Artifact inventory does not include feature <id>.` とともに `3` で終了し、何も書きません。

`--check-artifacts` は現在の技術証跡を書きます。欠けている出力は `pending` のままです。いずれかの確認が `pass` でない間、コマンドは `3` で終了します。

## 受け入れ、stale の結果、クリエイティブ確認

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

現在のバイトに対して対応する確認が合格したあとでのみ記録します。合格した確認の前に `app` を記録すると、`Current evidence is missing, stale or incomplete.` とともに `3` で終了します。

受け入れ済みの成果物は、`kind`、`path`、機能入力、または上流ダイジェストを含む入力が変わると `stale` になります。出力バイトが変わると `review-required` になります。確認を再実行し、新しい出力を見て、もう一度記録します。

スクリーンショット、動画、シーンの成果物には、人の判断が必要です:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

エージェントに `--approve-creative` を付けさせないでください。先に画像または録画を確認します。CLI の状態は `pending`、`stale`、`review-required`、`verified` です。別の pending-review 状態はありません。

## スクリーンショット、動画、または CSV がないとき

| 欠けている出力 | すること |
| --- | --- |
| `dist/index.html` | アプリをビルドし、もう一度 `app` を確認する |
| ガイドまたはローンチページ | リリース済み機能ラベルをそのファイルに書き、もう一度確認する |
| `docs/launch/export.png` | 実際の UI を撮り、その PNG を保存し、`screenshot` を確認する |
| `docs/launch/export.webm` | エクスポートの 5–30 秒のクリップを撮り、`demo` を確認する |
| CSV | アプリのエクスポートを実行し、ダウンロードしたファイルを期待する連絡先と比較する。アクセント付きの名前と会社名のカンマを含む |

pending の確認が次の行動です。合格したレビューではありません。

次: [トラブルシュート](../troubleshoot/troubleshoot.ja-JP.md)。
