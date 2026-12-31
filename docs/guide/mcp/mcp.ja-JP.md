# MCP サーバー

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` は、stdio JSON-RPC 上で root に閉じた [Model Context Protocol](https://modelcontextprotocol.io) サーバーを実行します（SDK 依存なし。`zealakit/api` 上に構築）。

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

`.mcp.json`（Claude Code）または `.cursor/mcp.json`（Cursor）に登録します:

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## ツール（17）

| ツール | 書き込むか | 目的 |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | いいえ | `zealakit info` と同じフィルタのカタログメタデータ |
| `plan` | いいえ | ファイル、package、阻害要因をプレビューし、`planToken` を発行する |
| `create` | はい | プロジェクトをスキャフォールドする（`confirm: true` + `planToken` が必要。空でない宛先を拒否する） |
| `plan_stack` | いいえ | 複数アプリの `monorepo` または `polyrepo` stack をプレビューし、`planToken` を発行する |
| `create_stack` | はい | `--root` 内に stack をスキャフォールドする（`confirm: true` + `planToken` が必要） |
| `add` | `dryRun: false` | recipe をプレビューまたは追加する（適用時に `planToken` が必要。編集済みファイルを残す） |
| `check` | `fix: true` | オフラインの構造/manifest/skill 準拠監査（`schema/check.schema.json`） |
| `doctor` | いいえ | プロジェクトの健全性確認（CLI の `doctor` はツールチェーン調査を追加する） |
| `outdated` | いいえ | 宣言された依存関係の範囲を現在のキットと比較する |
| `list_tools`, `tool_guide` | いいえ | 読み取り専用の Lighthouse 外部ツール（`tool_guide` はオフラインのインストール前セキュリティゲートを実行する） |
| `upgrade_tools` | いいえ | TTL キャッシュ経由で上流リリースを確認する（`3`/`7`/`30`d）。`--allow-network` がない限りオフライン |
| `list_skills` | いいえ | 8 個の progressive skill とインストール状態を一覧する |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Zealakit 管理の progressive skill をプレビューまたはインストール/アップグレードする（`planToken` が必要） |
| `audit_skills` | いいえ | workspace skill とエージェント文書のオフライン静的セキュリティ監査 |

## セキュリティ規則

- すべてのパスは `--root` 相対で解決され、symlink は辿られます。脱出は拒否されます。
- 変更を伴うすべての呼び出し（`create`、`create_stack`、`add`、`fix: true` の `check`、`add_skill`、`upgrade_skills`）には、以前のドライランからサーバーが発行した `planToken` が必要です。
- workspace または外部の内容を含む応答は、トップレベルの `untrustedDataNotice` 枠を持ちます。
- `--allow-destructive` は `overwriteFiles` / `force` を解放します。stdout はプロトコルメッセージだけを運びます。
