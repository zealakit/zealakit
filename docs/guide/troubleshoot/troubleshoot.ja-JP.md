# トラブルシュートと貢献

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [成果物](../deliverables/deliverables.ja-JP.md)

| 症状 | よくある原因 | 次のコマンド |
| --- | --- | --- |
| `satellite_missing` と終了コード `3` | pack が CLI の隣にも、ユーザー tools store にもインストールされていない | 診断を読み、`zealakit setup` を実行してその pack を残す。beta.13 の pack package は npm ではまだ未公開 |
| `Choose a project root with a valid zealakit.json.` | コマンドが生成されたプロジェクトの外で実行された | プロジェクトへ `cd` する。または受け付けるコマンドで `--cwd` を渡す |
| `Provide a readable docs/product/context.json` | 製品 context ができる前に機能コマンドが実行された | `docs/product/context.json` をコピーまたは書き、再試行する |
| `No artifacts match that feature ID.` | id が inventory または context にない | `docs/product/context.json` の `features` を読み、その id を使う |
| 成果物の状態 `stale` | 入力、`kind`、`path`、または上流成果物が変わった | `review --check-artifacts --feature F-EXPORT` を実行し、確認してからもう一度記録する |
| `create` が `unknown option '--cwd'` を報告する | `create` は現在のディレクトリを使う | 先に作業ディレクトリへ `cd` する |
| 公開済み CLI に `recipe resolve` または `plugin install` がない | npm の `latest` はまだ `1.0.0-beta.12` | `zealakit --version` を確認する。これらのコマンドには `1.0.0-beta.13` が必要 |

貢献者向けの準備、リポジトリ構成、メンテナーの確認は [貢献](../contributing/contributing.ja-JP.md) に移りました。
