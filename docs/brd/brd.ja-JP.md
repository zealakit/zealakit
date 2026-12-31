# Zealakit のビジネス要件

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**Checkout:** 未公開の `1.0.0-beta.13`。エージェント向けの接点とコマンドは [技術仕様](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) にあります。

## 対象読者

小さな製品を AI コーディングエージェントと一緒に作っています。エージェントには、同じプロジェクト事実、同じファイル構成、そしてまだあなたの確認が必要な項目の明確な一覧を再利用してほしい、という必要があります。

## 課題

製品の事実はセッションのたびに繰り返されます。名前を変えたあと、アプリ、ガイド、デモがずれてしまうことがあります。後のセッションは、すでに決まったことと、まだ終わっていないことを探し直すことになります。

## Zealakit が助けること

Zealakit はコーディングエージェントを支援します。plugin、skill、または MCP 接続により、エージェントは変更をプレビューし、あなたの承認を待ち、プロジェクトを書き、結果を確認できます。承認済みの製品事実とレビュー記録はプロジェクトに残るので、後のセッションが次に何をするかを尋ねられます。

製品の決定、スクリーンショットと動画の確認、リリースの承認は、引き続きあなたが行います。Zealakit は製品を公開せず、モデルも選びません。

## 例

フリーランスの担当者が、ローカルで動く連絡先リストを必要としています。あなたは機能を 1 つ承認します: `Export contacts to CSV`。クラウド同期は提案のままなので、ローンチページとガイドには入りません。

Vite React の template から始め、エクスポートを追加し、ブランドの色と声を 1 つに保ちます。そのあと、短いガイド、ローンチページ、実際のスクリーンショット、短いデモを用意します。後のセッションは同じファイルを読み、次の未完了の手順を示します。エクスポート機能の名前を変えると、関連する出力は確認対象として印が付きます。

確認済みの手順は [機能を 1 つ最後まで確認する](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.ja-JP.md) にあります。

## うまくいったと判断する基準

| ID | できること | 合格した確認が示すこと |
| --- | --- | --- |
| B1 | 新規実行でも同じプロジェクト構造を得る | 2 回のきれいな create が同じパスと依存関係を計画する。同じ recipe をもう一度追加しても、手動の編集は残る。 |
| B2 | 対象読者、用語、機能、ブランドを一度だけ書く | 事実が異なる別フォルダは分かれたままになる。新しいセッションは、ローカルファイルから 1 つの機能を開き直せる。 |
| B3 | 能力を尋ね、なぜその recipe が合うかを見る | 単純な recipe 1 つと案内付き recipe 1 つが、一致、却下された選択、残っている手動手順を示す。 |
| B4 | 動く例を仕上げる | 例のアプリがビルドでき、エクスポートした CSV が期待する連絡先と一致する。 |
| B5 | ガイド、ページ、スクリーンショット、デモを同じ機能名に保つ | 各出力がリリース済みの機能名を使う。その機能の名前を変えると、影響する出力に印が付く。 |
| B6 | 短い状態と次の手順を見る | 要約はサイズ制限内に収まる。未完了の項目は、阻害要因または次の行動を示す。 |
| B7 | 現在のインストールとワークフローを動かし続ける | core と pack のインストールは引き続き合格し、レポートは合格、失敗、保留の確認を分けられる。 |

これらの行は確認すべき結果です。beta.13 がすでにリリース受け入れを通過した記録ではありません。

## Zealakit の外に残る作業

製品の約束とクリエイティブファイルはあなたが承認します。コーディングエージェント、またはあなたが、アプリを実装し、スクリーンショットとデモを撮ります。エクスポートした CSV を期待する連絡先と比べる作業は手動の確認です。公開、予定設定、モデルのホスティングは、あなたまたはエージェントを実行するツールに残ります。
