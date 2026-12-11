# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` は stdio 上で [Model Context Protocol](https://modelcontextprotocol.io) サーバーを実行し、コーディングエージェントが CLI フラグを推測する代わりに構造化され検証された呼び出しでプロジェクトを計画、作成、更新、検証できるようにします。

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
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
| `create` | はい | `confirm: true` が必要。空でないターゲットは拒否されます |
| `plan_stack` | いいえ | マルチアプリ `monorepo`（Node workspace）または `polyrepo`（クロスエコシステム兄弟リポジトリ）のドライラン |
| `create_stack` | はい | `confirm: true` が必要。`--root` 内に `monorepo` workspace または `polyrepo` 兄弟リポジトリを作成 |
| `add` | `dryRun: false` のみ | プロジェクトにレシピを追加。競合は報告され、暗黙的に上書きされることはありません |
| `check` | `fix: true` のみ | 構造/マニフェスト/スキル準拠チェック（`schema/check.schema.json`） |
| `doctor` | いいえ | プロジェクトの健全性チェック（`zealakit.project.check()`）。CLI の `zealakit doctor` はツールチェーンチェックを追加 |
| `outdated` | いいえ | プロジェクトの依存関係範囲を現在のキットと比較 |
| `list_tools`, `tool_guide` | いいえ | 厳選された Lighthouse 外部ツールとセットアップ/ワークフローガイドを閲覧 |
| `upgrade_tools` | いいえ | オフラインフォールバック付きの TTL キャッシュ（`3`/`7`/`30` 日）を使用してアップストリームリリースを確認 |
| `list_skills` | いいえ | プログレッシブスキル（`design-patterns`、`system-design`）とインストール状況を一覧表示 |
| `add_skill`, `upgrade_skills` | `dryRun: false` のみ | 外部スキルに触れることなく Zealakit 管理のプログレッシブスキルをプレビューまたはインストール/アップグレード |

ルール: すべてのパスは `--root` からの相対パスであり、シンボリックリンクを辿って解決されます。ルート外に出るものはすべて拒否されます。stdout にはプロトコルメッセージのみが出力されます。サーバーは `zealakit/api` の上に JSON-RPC/stdio で直接実装されています（SDK 依存なし）。
