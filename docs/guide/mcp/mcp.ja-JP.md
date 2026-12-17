# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` は stdio 上で [Model Context Protocol](https://modelcontextprotocol.io) サーバーを実行し、コーディングエージェントが CLI フラグを推測する代わりに構造化され検証された呼び出しでプロジェクトを計画、作成、更新、検証できるようにします。

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

たとえば Claude Code（`.mcp.json`）や Cursor（`.cursor/mcp.json`）に登録します:

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | いいえ | `zealakit info` と同じフィルターを持つメタデータ |
| `plan` | いいえ | 新規プロジェクトのファイル、パッケージ、チェック項目、ブロッカー |
| `create` | はい | `confirm: true` と `plan` の `planToken` が必要。空でないターゲットは拒否されます |
| `plan_stack` | いいえ | マルチアプリ `monorepo`（Node workspace）または `polyrepo`（クロスエコシステム兄弟リポジトリ）のドライラン |
| `create_stack` | はい | `confirm: true` と `plan_stack` の `planToken` が必要。`--root` 内に `monorepo` workspace または `polyrepo` 兄弟リポジトリを作成 |
| `add` | `dryRun: false` のみ | プロジェクトにレシピを追加（`dryRun: false` には `planToken` が必要）。競合は報告され、暗黙的に上書きされることはありません |
| `check` | `fix: true` のみ | 構造/マニフェスト/スキル準拠チェック（`schema/check.schema.json`） |
| `doctor` | いいえ | プロジェクトの健全性チェック（`zealakit.project.check()`）。CLI の `zealakit doctor` はツールチェーンチェックを追加 |
| `outdated` | いいえ | プロジェクトの依存関係範囲を現在のキットと比較 |
| `list_tools`, `tool_guide` | いいえ | オプトイン・読み取り専用の Lighthouse 外部ツールとガイド（同等のプラグイン/スキル/CLI が有効な場合はプロアクティブ呼び出しを省略。`tool_guide` は `localDir?` を受け取り、非信頼データ境界付きのオフライン導入前セキュリティゲートを実行し、自動インストールは行いません） |
| `upgrade_tools` | いいえ | TTL キャッシュ（`3`/`7`/`30` 日）でアップストリームリリースを確認（`--allow-network` 未指定時は MCP でデフォルトオフライン） |
| `list_skills` | いいえ | プログレッシブスキル（`design-patterns`、`system-design`）とインストール状況を一覧表示 |
| `add_skill`, `upgrade_skills` | `dryRun: false` のみ | 外部スキルに触れることなく Zealakit 管理のプログレッシブスキルをプレビューまたはインストール/アップグレード（`dryRun: false` には `planToken` が必要） |
| `audit_skills` | いいえ | `--root` 内のワークスペースローカルスキル/エージェント文書または単体スキルディレクトリのオフライン静的セキュリティ監査 |

ルール: すべてのパスは `--root` からの相対パスであり、シンボリックリンクを辿って解決されます。ルート外に出るものはすべて拒否されます。書き込みツール（`create`、`create_stack`、`add`、`add_skill`、`upgrade_skills`）は事前のドライランで発行された `planToken` が必要で、ワークスペースや外部出力には非信頼データ警告が付与されます。`--read-only` で全書き込みツールを無効化、`--allow-network` で `upgrade_tools` の外部通信を許可、`--allow-destructive` で `overwriteFiles`/`force` を有効化できます。stdout にはプロトコルメッセージのみが出力されます。サーバーは `zealakit/api` の上に JSON-RPC/stdio で直接実装されています（SDK 依存なし）。
