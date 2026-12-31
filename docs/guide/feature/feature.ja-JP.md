# 機能を 1 つ最後まで確認する

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [はじめに](../../overview/overview.ja-JP.md#install)

この手順は `tests/fixtures/product-factory/contact-desk` の Contact Desk fixture を使います。リリース済みの機能 id は `F-EXPORT` です。そのラベルは `Export contacts to CSV` です。`F-SYNC` は提案のままで、ローンチ文面には入りません。

fixture は brief、`context.json`、期待する CSV、quickstart、ローンチページを提供します。あなたがまだ実装するアプリの代わりにはなりません。新しい `vite-react` スキャフォールドには、エクスポートボタンも `contacts.csv` もありません。

この例は使い捨てディレクトリに置いてください。個人のデモ checkout にコマンドを向けないでください。

## 例を準備する

[はじめに](../../overview/overview.ja-JP.md#install) のとおり CLI をインストールします。Contact Desk fixture は Zealakit リポジトリにあります。`/path/to/zealakit` をそのリポジトリパスに置き換えてください。そのあと:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` は機能の記録です。`features` を読み、そこに存在する id を使います。この fixture のリリース済み id は `F-EXPORT` です。id を勝手に作らないでください。

連絡先リストと CSV エクスポートは、引き続きアプリで実装し、`dist/index.html` が存在するようにビルドします。ガイド、ローンチページ、スクリーンショット、デモは別の出力です。スクリーンショットと動画には、UI が動いたあとの実際の撮影が必要です。

## recipe を resolve する

生成されたプロジェクトから:

```bash
zealakit recipe resolve fetch-client --json
```

`vite-react` では、確認済みの結果が `axios` を選びます。`fetch-client` は intent であり、recipe id ではありません。適用する前に recipe をプレビューします:

```bash
zealakit add axios --dry-run
```

確認済みのプレビューは `src/lib/fetcher/index.ts` と、`package.json` の `axios` を追加します。package はインストールしません。

同じ `vite-react` プロジェクト上の `relational-storage` は、その recipe が client scope をサポートしないため `drizzle-orm` を却下します。`hono` プロジェクトでは、`relational-storage` が `drizzle-orm` を選び、手動のデータベース手順も列挙します。そのパイロットは、すべての template のサポートを意味しません。

未知の intent は `chosenId` を `null` にして `0` で終了します。終了コード `0` を一致として扱わず、`nextAction` を読んでください。

## 成果物をレビューして再開する

inventory をプレビューし、それから書きます:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

ドライランは 5 つのエントリを表示し、何も書きません: `app`、`guide`、`page`、`screenshot`、`demo`。書き込み形式は `docs/product/artifacts.json` を作ります。

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

それらのファイルが存在する前は、各確認は `pending` で、コマンドは `3` で終了します。出力が存在したあと、合格した決定的な成果物を `review --record-artifact <id>` で記録します。スクリーンショットまたは動画には、確認したあとのあなたの `--approve-creative` も必要です。[成果物を確認する](../deliverables/deliverables.ja-JP.md) の手順が、stale の結果と欠けた撮影を扱います。

短い要約から再開します:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` と `--feature` は一緒に必要です。要約は次の行動を示します。アプリを再ビルドせず、クリエイティブファイルも承認しません。

次: [AI エージェントと作業する](../agents/agents.ja-JP.md)。
