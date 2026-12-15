# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**ドキュメントステータス:** 実装済み / 履歴（`feat/ai-agent-compliance-pivot` 上の `1.0.0-beta.6`）  
**リポジトリ:** `zealakit`（ルートワークスペース）  
**ベースラインコミット:** `10087ce`（`chore/manual-ci-review-and-docs`）  
**目標マイルストーン:** `1.0.0-beta.6`（ピボット + コンプライアンスエンジン + P0/P1 ハードニング）→ `1.0.0`（安定版コントラクト）  
**日付:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit は現在、4つのパッケージ（`@zealakit/core`、`@zealakit/ecosystem-node`、`@zealakit/ecosystem-go`、`@zealakit/ecosystem-python`）、4つのサーフェス（`apps/cli`、`apps/api`、`apps/mcp`、`monitor/`）、14個の基本テンプレート、および43個のコンポーザブルな recipe で構成される、マルチエコシステム（Node/TypeScript、Go、Python）の recipe ベース・プロジェクトスキャフォルダーとして動作しています。

`packages/core/src/discovery/**`、`packages/core/src/profiles/**`、`apps/cli/src/discovery/**`、および18個の discovery 専用定数モジュールにまたがる約5,300行のコードが **Project Discovery** を実装しています。これは非技術系ユーザーがスタックを選択するのを支援するために元々構築された、決定論的アンケート、重み付けされたテンプレート/recipe スコアリングエンジン、およびローカルセッションフィードバックストアです。

### 1.2 Why Pivot Now

1. **重複したインテントマッチング:** AI コーディングエージェント（Claude Code、Cursor、Codex、OpenCode）は、リポジトリのコンテキストや自然言語の要件からスタックの選択をすでに直接推論できます。Zealakit 内部に並行するアンケートツリー、スコア重み、プロファイルメタデータを維持することは、エージェントがネイティブに行う推論を重複させるだけでなく、巨大なサーフェス領域（`profiles`、`discovery`、`recommend` MCP ツール、16個のユニットテストスイート）を生み出し、新しいテンプレートやエコシステムの追加を遅らせます（Python テンプレートが現在 `discoverable: false` を設定し、Discovery カバレッジから外れている点に注意してください）。
2. **エージェントとチームに本当に欠けているもの:** エージェントに必要なのは推奨ウィザードではなく、**決定論的な実行と検証可能な構造**です：
   - 構造化されたカタログ検査（`info --json`、`list_templates`、`list_recipes`）。
   - ディスクへの書き込み前の必須 dry-run プレビュー（`plan --json`、`add --dry-run --json`）。
   - 明示的で fail-closed な**構造・コンプライアンスチェッカー**（`zealakit check` `[NEW]` + 強化版 `zealakit doctor`）。機械可読な診断結果（`code`、`category`、`severity`、`rule`、`path`、`message`、`fixHint`、`autoFixable`）を返すことで、エージェントが決定論的ループ内で生成済みプロジェクトを検証し自己修復できるようにします（`archify` のエージェントワークフロー規律に従い、skill ガイド付き実行、構造化 JSON コントラクト、書き込み前の計画、自動構造検証を実現）。
   - エージェントに正確な inspect → plan → gate → verify → remediate → stop ワークフローを教える、ファーストクラスのコンシューマー向け **Zealakit Agent Skill（`SKILL.md`）**。
3. **`1.0.0` 以前のハードニング負債:** コードベース全体の監査により、外部 recipe の信頼ゲート（ユーザー確認前のネットワーク/tar 実行）、MCP `plan` のパス閉じ込め、`zealakit.config.json` の `install: true` 権限昇格、`createZealakit()` インスタンス間のレジストリアダプター分離、Python TOML の配列/コメント破損、`monitor/server.ts` のセキュリティ/ロールバック不備、および Python の CI/スキーマ整合性における P0/P1 ギャップが明らかになりました。

### 1.3 Strategic Direction

Zealakit を **AI-Agent-First Project Scaffolder & Structure Compliance Tool** として再位置付けし、以下を実現します：

1. **`discovery` を完全に廃止**し、`@zealakit/core` と CLI の複雑さを削減するとともに、より迅速なエコシステム間の整合性（Node、Go、Python）を実現します。
2. **`zealakit check` `[NEW]`、強化版 `zealakit doctor`、および MCP `check` `[NEW]` を通じて、構造コンプライアンスをコア製品機能へ引き上げます**。
3. **ハードニングされた MCP ツールおよび標準化された `--json` コントラクトとともに、ファーストクラスのコンシューマー向け Agent Skill（`skills/zealakit/SKILL.md` `[NEW]`）を出荷します**。
4. **人間向けの手動 CLI エルゴノミクスを100%保持します**（`create`、`add`、`stack`、`preset`、`recipe`、`info`、`doctor`、`outdated`）、全14個の `templates/`、全43個の `recipes/`、および生成されるすべてのプロジェクトエージェントスキャフォールディング（`AGENTS.md`、`CLAUDE.md`、`.agents/skills/*`、`.cursor -> .agents`）。

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **コンテキスト:** 空のディレクトリまたは既存の Zealakit プロジェクト内で、`skills/zealakit/SKILL.md` `[NEW]` に導かれながら `zealakit mcp` またはシェル CLI（`--json`）経由で呼び出されます。
- **ジャーニー:**
  1. **Inspect:** `zealakit.json` を読み取る（既存プロジェクトを変更する場合）か、`list_templates` / `list_recipes`（MCP）または `zealakit info --json`（CLI）をクエリして、有効なテンプレート ID、recipe ID、非互換性、および `dependsOn` チェーンを特定します。
  2. **Plan（必須 dry-run）:** `plan`（MCP）または `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` を実行し、`blockers`、`warnings`、`files`、`packageChanges`、および `changes`（`conflict` の差分）を検査します。
  3. **Gate & Execute:** `blockers` が空であり、かつユーザーの意図が確認された場合にのみ `create`（`confirm: true`）または `add`（`dryRun: false`）へ進みます。ユーザーの明示的な承認なしに `--trust-external` や `--overwrite-files` を決して渡しません。
  4. **Verify:** `check`（MCP）または `zealakit check --json`（既存プロジェクトでは加えて `outdated --json`）を実行し、レイアウト、エージェントドキュメント、`.cursor` シンボリックリンク、recipe ファイル、マニフェスト整合性、および `.env` キーを検証します。
  5. **Targeted Remediate:** `autoFixable: true` の項目に対して `zealakit check --fix --json`（または `fix: true` を指定した MCP `check`）を実行するか、`path` に対して `fixHint` の編集を適用し、その後 `check --json` を再実行します。
  6. **Stop:** 最大2回の修復ループの後、未解決の `blockers` がある場合、`add` をブロックするダーティな git ツリーがある場合、または人間による判断を必要とするユーザー編集ファイルの競合がある場合に停止します。

### 2.2 Persona 2 — Human Developer

- **コンテキスト:** ターミナルで対話的に、またはシェルフラグ/スクリプト経由で `zealakit` を実行します。
- **ジャーニー:**
  1. `zealakit create my-app` を実行し、`@clack/prompts` によるテンプレート/recipe 選択へ直接進みます（Discovery モードピッカーはありません）。
  2. またはフラグベースの決定論的フローを実行します：`zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`、`zealakit create my-stack --stack web=next,api=hono`、`zealakit create my-app --preset team-api`、または外部 recipe（`-w ./local-recipe` / `-w github:org/repo`）。
  3. `zealakit add`、`zealakit check`、`zealakit doctor`、`zealakit outdated`、`zealakit preset`、および `zealakit recipe init/validate` を使用してプロジェクトを継続的に保守します。

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **コンテキスト:** チーム全体でマルチリポジトリまたはマルチアプリワークスペースのアーキテクチャ、AI エージェントスキル、および依存関係の鮮度を標準化します。
- **ジャーニー:**
  1. CI/PR パイプラインに `zealakit check --strict --json` を追加し、`AGENTS.md`、`.agents/skills/*`、`.cursor` シンボリックリンク、必須 recipe ファイル、スクリプト、または `.env.example` キーのドリフトが発生した場合に実行可能な診断情報とともにビルドを失敗させます。
  2. 社内共有プリセット（`./zealakit.config.json`）および宣言的な外部 recipe（`zealakit recipe validate` で検証される `recipe.json`）を作成します。
  3. `pnpm monitor`（`monitor/server.ts`）を使用してキットの依存関係を内部的に保守し、社内開発者ポータルや自動化スクリプトで `zealakit/api` を利用します。

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **100% 維持** | 全14テンプレート（`templates/node/*` [9]、`templates/go/*` [3]、`templates/python/*` [2]）および全43 recipe（`recipes/node/*` [28] + `client-shared-pieces`、`recipes/go/*` [9]、`recipes/python/*` [6]、`recipes/_shared/repo-docs`）。 |
| **Generated Agent Scaffolding** | **維持・ハードニング** | `AGENTS.md`、`CLAUDE.md`、`.agents/skills/*`、`.cursor -> .agents` シンボリックリンク、`scaffold/agent-entry.md` 挿入、`docs-profile.ts` / `repo-docs`、`scripts/sync-shared-skills.ts`。 |
| **4 Product Surfaces** | **維持・アップグレード** | `apps/cli`、`apps/api`（`zealakit/api`）、`apps/mcp`、`monitor/`。 |
| **3 Ecosystem Plugins** | **維持・整合性確保** | `@zealakit/core`、`@zealakit/ecosystem-node`、`@zealakit/ecosystem-go`、`@zealakit/ecosystem-python`。 |
| **Manual CLI Workflows** | **維持** | `create`（対話式、フラグ、`--preset`、`--stack`、`--dry-run`、`--json`）、`add`、`info`、`doctor`、`outdated`、`preset`、`recipe`、`mcp`。 |
| **Structure Compliance Engine** | **追加（`[NEW]`）** | `zealakit check`（`apps/cli/src/check.ts`）、`packages/core/src/project/check.ts`、`schema/check.schema.json`、MCP `check` ツール、`zealakit.project.check()` 構造化診断、強化版 `doctor`。 |
| **Consumer Agent Skill** | **追加（`[NEW]`）** | `skills/zealakit/SKILL.md`、`skills/zealakit/reference.md`、`zealakit skill install`、キット保守者用スキルのリネーム `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`。 |
| **Security & Correctness Hardening** | **アップグレード** | 外部 recipe 信頼ゲート、アーカイブ/キャッシュ/Python/Go 検証、MCP パス閉じ込めとスキーマ除去、設定 `install` ガード、スコープ付きレジストリアダプター、Python TOML パーサー/エディター、`monitor/` セキュリティとロールバック、Python CI/スキーマ整合性。 |

### 3.2 Out-of-Scope / Non-Goals

- **インテントアンケートまたはスタックスコアリングエンジン:** Zealakit は非技術的なプロダクト質問を行わず、重み付けヒューリスティックでスタックをランク付けしません。
- **AST レベルのアプリケーションビジネスロジックコード生成:** recipe はオーバーレイ、マニフェストマージ、決定論的ファイル変換を適用します。Zealakit はスキーマからドメインモデル、ルート、CRUD ハンドラーをスキャフォールドしません。
- **リモートテレメトリまたはクラウド分析:** 使用状況データ、フィードバックメトリクス、プロジェクト内容がネットワーク経由で送信されることはありません。
- **任意の非 Zealakit リポジトリのリンティング:** `zealakit check` は `zealakit.json`（v1）または `zealakit-stack.json`（v2）で管理されるリポジトリを検証します。マニフェストのないディレクトリに対しては、`isZealakitProject: false` をクリーンに報告します（一方、`zealakit doctor` は引き続きローカルの Node/Go/Python ランタイムの健全性を報告します）。

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | AI エージェントがテンプレート/recipe を直接選択するため、約5.3k LOC と起動時のプロファイル結合を削除します。 | `zealakit info --json` / `zealakit/api` `metadata.*` + `skills/zealakit/SKILL.md` `[NEW]` に導かれるエージェント推論。 |
| Discovery-only constants | `packages/core/src/constants/` 内の18個の定数ファイル + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | Discovery アンケート、スコアリング、および `info` の Discovery フィルターでのみ消費されていました。 | 保持される定数：`ECOSYSTEMS`、`SCOPES`、`RECIPE_CATEGORIES`、`UI_FRAMEWORKS`。 |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `create`/`info` 上の `--discover`, `zealakit discovery` | 対話式 `create` が手動テンプレート/recipe プロンプトへ直接進むため、CLI フィードバックストアが不要になります。 | `zealakit create`（対話式/フラグ）および `zealakit create --dry-run --json`。 |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | `profiles/` がないと `capabilities` と `projectTypes` の信頼できる情報源がなくなるため、`INFO_SCHEMA_VERSION` を `4` → `5` へ上げます。 | `zealakit info --ecosystem --scope --category --template --recipe --json`。 |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | 重複するステートフル/ステートレス推奨 API を削除し、`ScaffoldValidationError` と `ScaffoldCommitError` を保持します。 | MCP `list_templates`、`list_recipes`、`plan`、`create`、`add`、`check` `[NEW]`、`doctor`、`outdated`。 |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16個のユニットテストファイル | Discovery 削除後は不要となるコントラクト成果物です。 | `schema/check.schema.json` `[NEW]` および更新された `docs/stability.md`、`docs/mcp.md`、`docs/programmatic-api.md`。 |

> **明示的な保持に関する注記:** `packages/core/src/scaffold/docs-profile.ts`、`.agents/skills/repo-docs/profile.json`、`scripts/sync-shared-skills.ts`、`monitor/` のマニフェスト検出（`discoverManifests`）、および手動プロンプトの UI ヒント（`oxc.ts`、`hookform-zod.ts`、`vee-validate-zod.ts` 内の `hint: "Recommended"`）は Project Discovery の一部**ではなく**、そのまま保持されます。

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — 直接的な手動およびフラグベースの `create`:**
  - 対話モードの `zealakit create` は、Discovery モードピッカーなしで `@clack/prompts` による手動テンプレート/recipe 選択へ直接進みます。
  - 非対話モードでは `-t/--template`、`-w/--with`、`--pm`、`--install`/`--no-install`、`--git`/`--no-git`、`--preset`、`--config`、`--trust-external`、`--dry-run`、`--json`、および `-y/--yes` をサポートします。
  - _受け入れ基準:_ `zealakit create --discover` を実行すると、`zealakit create` を案内して `ExitCode.USAGE`（`2`）で終了します。非 discovery の `create` ユニットテスト、スキャフォールドテスト、および `create --json` コントラクトテストがすべて合格します。

- **FR-02 (`P0`) — インクリメンタル `add` およびマルチアプリ `stack` スキャフォールディング:**
  - `zealakit add <recipes...>` はクリーンなベースライン + ターゲットステージに対して差分を計算し、デフォルトでユーザーが編集したファイルを保持し（unified diff を出力）、`--overwrite-files`（バックアップ付き）、`--dry-run`、`--json`、`--force`（ダーティな git ツリー用）、および stack ワークスペース向けの `--app <name>` をサポートします。
  - `zealakit create <name> --stack <spec>` は、ルートに `zealakit.json`（`schemaVersion: 2`）を持つマルチアプリワークスペースを生成します。
  - _受け入れ基準:_ `create --stack ... --json` は解決済みの設定デフォルト値と `yes: true` を継承し、`schema/stack-result.schema.json` に従って有効な JSON を出力します。`applyAddPlan` はロールバック復元を `try/catch` でラップし、部分的な復元失敗が元のエラーを覆い隠さないようにします。

- **FR-03 (`P1`) — レイヤード `preset` および外部 `recipe` ワークフロー:**
  - `zealakit preset list/save/remove` はユーザー設定（`$XDG_CONFIG_HOME/zealakit/config.json`）と `./zealakit.config.json` にまたがるレイヤード設定をサポートします。
  - `zealakit recipe init` は `--ecosystem <node|go|python>` をサポートし（暗黙的に `node` へフォールバックせず無効な値を拒否）、`zealakit recipe validate` は Node、Go、および Python のルールに対して `recipe.json` を検証します。
  - _受け入れ基準:_ `readConfigFile` はファイルシステムの権限エラー（`EPERM`/`EACCES`）と無効な JSON を区別します。`removePreset` は `writeUserPresets` が成功した後にのみレガシーの `presets.json` を削除します。`defaults.packageManager` と `defaults.pm` の両方が受け入れられます。

- **FR-04 (`P1`) — 合理化されたカタログメタデータ（`info` v5）:**
  - `zealakit info` / `getInfo()` は `INFO_SCHEMA_VERSION = 5` の下でエコシステム、スコープ、UI フレームワーク、recipe カテゴリ、テンプレート、recipe、および互換性ルールを返し、Discovery プロファイル、`projectTypes`、および `capabilities` を除外します。
  - `getInfo()` は 3× `O(T × R)` の同期ファイルシステム走査を繰り返すのではなく、呼び出しごとに `checkRecipeCompatibility` をキャッシュします。
  - _受け入れ基準:_ `zealakit info --json` は更新された `schema/info.schema.json` に対してクリーンに検証されます。`zealakit info --discover`、`--project-type`、および `--capability` は `ExitCode.USAGE`（`2`）でクリーンに失敗します。

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — テンプレートおよび Recipe カタログの整合性:**
  - Discovery 削除後も、全14テンプレート（`node`、`go`、`python`）、43 recipe、`overlays/<overlayId>/`、`srcDir` 畳み込み（例：Nuxt の `app/`）、および `scripts/sync-shared-skills.ts`（`repo-docs`）は完全に同一に動作します。
  - _受け入れ基準:_ `pnpm check:skills` が合格します。`inventory.ts`、`copy.ts`、および構造チェックは `_gitignore`（ルートおよびネスト）と `TEMPLATE_SKIP_NAMES` / `vendor` に対して単一の一貫したルールを共有します。

- **FR-06 (`P1`) — 信頼性の高いエージェントドキュメントおよび変換エンジン:**
  - `insertAgentEntry`（`AGENTS.md` / `CLAUDE.md`）は、`agent-entry.md` 内の CRLF 改行コードおよび `$` パターン（`$&`、`$$`、`$1`）を破損や暗黙の欠落なしに処理します。
  - `stringifyJsonDocument` は、オブジェクトまたは配列に `undefined` が含まれる場合でも有効な JSON を出力します。
  - _受け入れ基準:_ ユニットテストにより、CRLF の `AGENTS.md` 挿入、`agent-entry.md` 内の `$&`/`$1` リテラル保持、および `undefined` プロパティ/要素に対する有効な JSON 出力が検証されます。

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — 決定論的構造・コンプライアンスエンジン（`zealakit check` `[NEW]`）:**
  - CLI コマンド `zealakit check [dir]`（`apps/cli/src/check.ts` `[NEW]`）およびコアエンジン（`packages/core/src/project/check.ts` `[NEW]`、`zealakit.project.check()` 経由で公開）を提供します。
  - `zealakit.json`（v1）または `zealakit-stack.json`（v2）とテンプレート/recipe メタデータから、5つのカテゴリにわたってコンプライアンスを評価します：
    1. **`manifest`:** `zealakit.json` / `zealakit-stack.json` の妥当性、既知のテンプレート/recipe ID、キットバージョンの最新性、外部 recipe の SHA ピン留め。
    2. **`layout`:** 漏洩したキットメタディレクトリ（`overlays`、`shared`、`scaffold`、`pnpm-workspace.yaml`）の不在、`srcDir` 畳み込みの遵守（`nuxt` 上に余分な `src/` がないこと）、テンプレート/recipe ファイルの存在（`_gitignore` → `.gitignore` を正規化）、プロジェクトの realpath 外へ脱出するシンボリックリンクがないこと、およびテンプレート/recipe で宣言された任意の宣言的 `StructureRuleSet`。
    3. **`agent-skills`:** `.agents/` ディレクトリの妥当性、ルート内の `.agents` を文字通り指す `.cursor` 相対シンボリックリンク、`AGENTS.md`/`CLAUDE.md` の存在、適用されたすべての recipe の `scaffold/agent-entry.md` の内容が `AGENTS.md`/`CLAUDE.md` 内に存在すること、すべてのテンプレート/recipe の `.agents/skills/<name>/SKILL.md` の存在、および `docs`/`docs-go`/`docs-python` 適用時の `repo-docs` プロファイル + `scripts/check-docs.mjs`。
    4. **`dependencies`:** マニフェストファイルの存在（`package.json`、`go.mod`、`pyproject.toml`）、適用された recipe が要求する宣言済みパッケージ/モジュールおよびスクリプト、ならびにインストール状態（`node_modules`、`go.sum`、`.venv`）。
    5. **`env`:** `.env.example` の存在（recipe が env セクションを出力する場合）、`.env` の存在確認、および `.env.example` と `.env` 間のキー整合性。
  - _受け入れ基準:_ 一時コピーをステージングせずに一般的なプロジェクト上で読み取り専用・オフラインにて 200ms 未満で完了します。読み取り不能なファイルや不正なマニフェストでも例外をスローしません。stack ワークスペース（`--app <name>` または全メンバー）をサポートします。

- **FR-08 (`P0`) — アクション可能な `StructureDiagnostic` JSON コントラクトおよび `--strict` モード:**
  - `zealakit check --json` は、`summary`（`errors`、`warnings`、`info`、`autoFixable`）および `diagnostics: StructureDiagnostic[]`（各項目は `code`、`category`、`severity`、`rule`、`path`、`message`、`fixHint`、`autoFixable` を含む）を含むスキーマ検証済みエンベロープ（`schema/check.schema.json` `[NEW]`）を出力します。
  - 終了コード：`error` 診断がゼロ（かつ `--strict` 下では `warn` 診断もゼロ）の場合は `0`、いずれかの `error` が存在する（または `--strict` 下でいずれかの `warn` が存在する）場合は `3`、使用法エラーは `2`、内部失敗は `1`。
  - _受け入れ基準:_ `contract-schemas.test.ts` において Node、Go、Python、および stack フィクスチャに対して `schema/check.schema.json` `[NEW]` で検証されます。

- **FR-09 (`P1`) — 安全な構造自動修復（`--fix`）:**
  - `zealakit check --fix` は厳密に `autoFixable: true` の構造欠陥のみを修復します：`.cursor -> .agents` シンボリックリンクの再作成、欠落した `agent-entry.md` セクションの `AGENTS.md`/`CLAUDE.md` への再挿入、キットからの欠落 `.agents/skills/*` ファイルの復元、および欠落 `scripts/check-docs.mjs` のコピー。
  - `--fix` はユーザーのソースコード、`.env`、または `package.json`/`go.mod`/`pyproject.toml` を決して上書きせず、`--force` が渡されない限りダーティな git ツリーを拒否します。
  - _受け入れ基準:_ JSON 出力で `appliedFixes` を返し、修正適用後に診断をクリーンに再評価します。

- **FR-10 (`P1`) — 強化版 `zealakit doctor`:**
  - 完全なランタイム/ツールチェーン検証（`apps/cli/src/doctor.ts:55-64` の Node semver minor/patch チェック修正、Go `detectGoEnvironment`、および強化版 Python `detectPythonEnvironment`）を新しい構造コンプライアンスレポート（`project` / `stack` 診断）と統合します。
  - _受け入れ基準:_ `schema/doctor.schema.json` が `python`、`stack`、およびプロジェクトコンプライアンス診断を正確にモデル化し、`doctor --json` が全3エコシステムでスキーマ検証に合格します。

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — コンシューマー向け Zealakit Agent Skill（`skills/zealakit/SKILL.md` `[NEW]`）:**
  - 既存の保守者用スキル `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` をリネームし、名前と目的の曖昧さを排除します。
  - 公開される `zealakit` npm パッケージ内に同梱される（`package.json:files` に `"skills"` を含める）コンシューマー向けスキル `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]` を作成し、エージェントの操作ループ（ステップ 0 事前バージョン確認・アップグレード → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → 停止条件）を文書化します。
  - プロジェクトやエージェントハーネスがスキルをローカルにインストール/同期できるよう、`zealakit skill install [--dir <path>]` `[NEW]`（およびオプションでスキャフォールド/チェック時に `.agents/skills/zealakit/` へインストール）を提供します。
  - _受け入れ基準:_ スキルが `repo-docs` のスタイル/リンクチェックに合格します。`SKILL.md` の指示のみに従って実行するエージェントが、有効なフラグと MCP ツール名を使用して `plan` → `create` → `add` → `check` ループを完了します。

- **FR-12 (`P0`) — ハードニングされた MCP サーバー（`apps/mcp/src/server.ts`）:**
  - 8つのツールを公開します：`list_templates`、`list_recipes`、`plan`、`create`、`add`、`check` `[NEW]`、`doctor`、`outdated`（`recommend` と `list_templates.discovery` は削除）。
  - `plan` を含む**すべての**パス受け取りツールで `resolveInsideRoot` を強制し（`../../etc` の存在プロービングを防止）、`rel.startsWith("..")` バグ（`..foo`）を修正し、`validateInputSchema` で未宣言の入力プロパティを除去し、JSON-RPC 2.0 エンベロープと `id` を検証し、リクエスト `queue` 内の拒否された書き込みから回復し、`input` エラーを処理します。
  - _受け入れ基準:_ `tests/unit/mcp.test.ts` が全8ツール、`plan` のパストラバーサル拒否、`..foo` の受け入れ、余分なキーの除去、および `check` ツールの実行を検証します。

- **FR-13 (`P1`) — 標準化された CLI `--json` エンベロープ:**
  - `--json` 対応のすべてのコマンド（`create`、`add`、`stack`、`check`、`outdated`、`info`、`recipe validate`、`preset list`）が成功状態とエラー状態の両方で `stdout` に有効な JSON を出力し、`--json` が渡された場合は `stderr` へのプレーンテキスト漏洩をゼロにします。
  - エラーエンベロープは `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` に標準化します（`info --json` は成功時に `{ schemaVersion, command, filters, data }` を保持し、使用法エラー時にエラーエンベロープを使用します）。
  - _受け入れ基準:_ すべてのコマンドの `--json` モードにおける早期の使用法/検証失敗が、スキーマに一致するパース可能な JSON を `stdout` に生成し、`stderr` を空にします。

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — 外部 Recipe 信頼ゲートとアーカイブハードニング:**
  - `create`、`add`、`outdated`、`doctor`、および `check` において、ネットワークフェッチや `tar` 展開を実行する**前に**外部スペックを解析してローカルキャッシュを確認し、最初に `--trust-external`（非対話）または対話式プロンプト（`create` と `add` の両方で `initialValue: false`）を要求します。`outdated` と `check` に `--trust-external` を追加します。
  - `GITHUB_NAME` 内の `.` および `..` を拒否し、`maxArchiveBytes` でのハードアボート付きでアーカイブバイトをストリーム処理し（`content-length` 省略時の OOM を防止）、tar の特殊ファイル（`p`、`b`、`c`、`s`）と改行を含むファイル名を拒否し、`tar -xzf` に `--no-same-permissions --no-same-owner` を渡し、`apps/cli/src/external.ts` における衝突する recipe の push と重複 ID の上書きを修正し、`isExternalRecipeSpec` で Windows パスを認識し、`packages/core/src/recipes/data.ts` で外部 Python/Go recipe 向けの PEP 508 URL/VCS および `go.mod` ディレクティブ検証を追加します。
  - _受け入れ基準:_ 外部確認が拒否された場合や `--trust-external` がない場合に、ネットワーク呼び出しがゼロかつ `tar` 呼び出しがゼロであることをセキュリティテストで検証します。

- **FR-15 (`P0`) — 信頼できないプロジェクト設定の `install` ガード:**
  - `./zealakit.config.json` の `defaults.install: true` / `defaults.git: true`（またはプロジェクトレベルのプリセット `install: true`）は、CLI の `--install`/`--git` で明示的に要求されない限り、非対話実行（`-y` なしの `create app -w oxc` や `create app --preset p` を含む）においてパッケージインストールや git init を決してトリガーしません。
  - _受け入れ基準:_ 悪意のある `./zealakit.config.json`（`{"defaults":{"install":true}}`）が存在するディレクトリでの `zealakit create app -w oxc` が `npm/pnpm install` を実行しないことをテストで確認します。

- **FR-16 (`P0`) — レジストリ・アダプター分離とシンボリックリンク安全性:**
  - `packages/core/src/scaffold/manifest.ts` 内のモジュールグローバル `Map` から `adapters`（および `detectors`）を `Registry` へ移動し、`AsyncLocalStorage` 経由で分離して `clearRegistry()` でクリアします。これに合わせて `ZealakitOptions.ecosystems` の JSDoc を更新します。
  - `withDefaultRecipes(scope, recipeIds, ecosystem)` を `ecosystem` でフィルタリングします。
  - `plan.ts` および `validation/index.ts` でアダプターを解決する前にテンプレートの存在を検証し、`commit.ts` のダングリングシンボリックリンクおよび `target-dir.ts` の通常ファイル `targetDir`（`ENOTDIR`）を処理し、`assertStagingRealPath` の macOS `/var` → `/private/var` 比較を修正し、共有の `writeStagedFile`、`mergeGoSum`、`copyDocsChecker` における `mkdirSync` および既存ファイル上書き前、ならびに各 `copyRecipe` 後にシンボリックリンクをチェックします。
  - _受け入れ基準:_ 並行または順次実行される `createZealakit({ ecosystems: [goEcosystem] })` と `createZealakit({ ecosystems: [nodeEcosystem] })` インスタンスが、アダプターを共有したりエコシステム間でデフォルト recipe を漏洩したりしないこと。

- **FR-17 (`P0`/`P1`) — Python および Go エコシステムの整合性:**
  - **Python (`P0`):** `packages/ecosystem-python/src/toml.ts` を修正し、インラインの閉じ `]` が後続の `[project]` キーを削除しないようにし、`#` コメントがアクティブな依存関係としてコメント解除されないようにし、`[project] # comment` と CRLF を保持し、シングルクォート文字列を機能させ、`recipeRequirements` で PEP 508 extras と大文字/小文字の正規化を尊重するようにします。
  - **Go (`P1`):** 競合検出付きの `recipe.manifest.goModules` 上の `goManifestAdapter.planMerges()` を実装し、`validateGoOutput` で `goModules` とエージェントドキュメントを検証し、Go プレリリース（`go1.24rc1`）向けに `GO_VERSION_RE` と `extractGoVersionLabel` を修正し、`modulePathForProject` の先頭セグメントのドットチェックを修正し、`docker-go.ts` に `redis` サポートを追加し、共有の `@zealakit/core/ecosystem` ランナー経由で Windows `.cmd`/`.bat` spawn `EINVAL` および孫プロセスのパイプタイムアウトハングを修正します。
  - **整合性 (`P1`):** 全3エコシステム間で `schema/outdated.schema.json`、`schema/recipe.schema.json`、`schema/doctor.schema.json`、および `schema/create-result.schema.json` を同期し、`tests/scaffold/matrix.test.ts`、`api-public-exports.test.ts`、`contract-schemas.test.ts`、`test-e2e-pack.ts`、`tests/integration/external-consumer/consumer.mjs`、CI（`ci.yml`）、および `publish.yml` に Python カバレッジを追加します。

- **FR-18 (`P1`) — ローカル依存関係モニターのセキュリティと信頼性:**
  - `POST /api/refresh` で `isAllowedMutationRequest` を要求し、`GET /api/versions` で npm パッケージ名を検証して `registryCache` に上限を設け、最初のマニフェストの結果をキャッシュするのではなくマニフェストの `declared` バージョンごとに `latestPatch`/`latestMinor` を計算し、一括更新で変更された recipe `.ts` ファイルを `lockfileSynced: true` とマークせずにバックアップおよびロールバックし、ミューテーション並行ロックを追加し、無効な入力に対して HTTP `400`/`413` を返し、レジストリフェッチにタイムアウトと並行数制限を追加し、Pico CSS を SRI + CSP でピン留めし、古い `Biome` AI プロンプトを `Oxlint + Oxfmt` に更新して `@zealakit/ecosystem-python` を追加します。
  - _受け入れ基準:_ モニターのユニット/統合テストにより、`/api/refresh` での CSRF 拒否、一括更新失敗時の recipe `.ts` ファイルのロールバック、およびマニフェストごとの正確な patch/minor ターゲットが検証されます。

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`、`check`、および `materialize` は、同一の入力とディスク状態に対して同一の出力を生成します。 | スナップショットおよびコントラクトテスト（`plan.test.ts`、`project-check.test.ts` `[NEW]`）。 |
| **NFR-02** | **Offline-First & Fail-Closed** | 明示的な同意フラグなしに、`plan`、`check`、`info`、またはゲートされた `create`/`add`/`outdated`/`doctor` の実行中にネットワーク呼び出しや外部サブプロセスのインストールは発生しません。 | ネットワーク遮断サンドボックステスト + 信頼ゲートユニットテスト。 |
| **NFR-03** | **Performance** | `zealakit check` は一般的な生成プロジェクト上で 200ms 未満で完了します（一時ステージングなし）。`getInfo()` は呼び出しごとに1回 recipe 互換性をキャッシュします（3× `O(T × R)` 同期 FS スイープを排除）。 | ユニットスイート内のベンチマーク / タイミングアサーション。 |
| **NFR-04** | **Contract Stability** | すべての CLI `--help` スナップショット、JSON スキーマ（`schema/*.schema.json`）、終了コード（`0/1/2/3`）、`zealakit.json` v1/v2、および `@zealakit/core` + `zealakit/api` エクスポートはコントラクトテストによってロックされます。 | `contract-cli.test.ts`、`contract-schemas.test.ts`、`api-public-exports.test.ts`、`check:exports`。 |
| **NFR-05** | **Cross-Platform** | macOS（`/var` → `/private/var` realpath を含む）、Linux、および Windows（`.cmd`/`.bat` シム、引用符付き `PATH`、予約済みデバイス名 `con`/`nul`/`com1`…、CRLF 保持、バックスラッシュ外部パス、開発者モードのシンボリックリンクエラーヒント）の完全サポート。 | クロスプラットフォームパスおよび実行可能ファイルユニットテスト + CI マトリックス。 |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`、ESM のみ、`oxlint --deny-warnings`、`oxfmt --check`、`type` エイリアス（`interface` 禁止）。公開 tarball はルート `types` の不一致を修正し、`skills/` + `schema/` を含み、肥大化した `dist/*.map`（> 1.72 MB）を除外します。 | `pnpm check`、`pnpm typecheck`、`pnpm test:pack`、`pnpm test:integration`。 |
| **NFR-07** | **Test Hermeticity** | CLI ユニットテストは分離された一時 `HOME` および `XDG_CONFIG_HOME` で実行され、開発者の `~/.config/zealakit/config.json` を読み取ったり依存したりしません。 | クリーンまたはカスタムの `HOME` / `XDG_CONFIG_HOME` でユニットスイートが同一に合格します。 |

---

## 6. Success Metrics & Release Readiness Criteria

戦略的ピボットとハードニングプログラムは、以下のゲートが**すべて**合格した時点で `1.0.0-beta.6`（および外部ベイク後の `1.0.0` 昇格）への準備が完了します：

1. **Zero Discovery Residue:** `packages/core/src/discovery`、`packages/core/src/profiles`、および `apps/cli/src/discovery` が削除され、リポジトリ全体の検索で履歴 `CHANGELOG.md` エントリ以外に `discovery` / `--discover` / `recommend` のコード参照がゼロであることが確認されていること。
2. **All P0 & P1 Fixes Verified:** すべての P0 セキュリティ/データ損失問題（S1–S8、Python TOML、`presets.ts` `EPERM`、レジストリアダプター分離、`package.json` `types`/バージョン、`.gitignore`）および P1 バグに専用のリグレッションテストがあること。
3. **Compliance Engine Green:** `zealakit check --json` および MCP `check` が、`--strict` と `--fix` のラウンドトリップを含め、Node、Go、Python、および stack ワークスペースフィクスチャ全体でスキーマ検証（`schema/check.schema.json`）に合格すること。
4. **Agent Loop Verified:** 自動統合テストが MCP および CLI `--json` 経由で `skills/zealakit/SKILL.md` ワークフロー（`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`）をシミュレートし、エラーやガードされていない書き込みがゼロであること。
5. **Full Toolchain & CI Gate:** `pnpm check`、`pnpm typecheck`、`pnpm check:exports`、`pnpm check:skills`、`pnpm docs:check`、`pnpm test`（`unit` + `scaffold`）、`pnpm test:go`、`pnpm test:python`、`pnpm test:pack`、および `pnpm test:integration` が `.github/workflows/ci.yml` と `.github/workflows/publish.yml` においてすべて `0` で終了すること。
