# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**ドキュメントステータス:** 実装済み / 履歴（`feat/ai-agent-compliance-pivot` 上の `1.0.0-beta.6`）  
**関連 BRD:** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md)  
**リポジトリ:** `zealakit`（ルートワークスペース）  
**ベースラインコミット:** `10087ce`（`chore/manual-ci-review-and-docs`）  
**規約:** ESM `.js` インポート、TypeScript `type` エイリアス（`interface` は使用禁止）、kebab-case ファイル名、Node `>=22.12.0`、Oxlint（`--deny-warnings`）+ Oxfmt。  
**表記:** 提案されるすべての新規ファイル、ディレクトリ、コマンド、ツール、およびスキーマには `[NEW]` が付記されています。

---

## 1. Target System Architecture

### 1.1 Module & Dependency Architecture

```mermaid
flowchart TD
    subgraph Surfaces
        CLI["apps/cli (CLI Binary)"]
        API["apps/api (zealakit/api)"]
        MCP["apps/mcp (Stdio JSON-RPC 2.0)"]
        MON["monitor/ (Local Dep Monitor)"]
    end

    subgraph ConsumerSkill["Consumer Skill [NEW]"]
        SKILL["skills/zealakit/SKILL.md + reference.md"]
    end

    subgraph Ecosystems["Ecosystem Plugins (via @zealakit/core/ecosystem)"]
        NODE["@zealakit/ecosystem-node"]
        GO["@zealakit/ecosystem-go"]
        PY["@zealakit/ecosystem-python"]
    end

    subgraph Core["@zealakit/core (Zero ecosystem imports, Zero discovery/)"]
        REG["Registry + AsyncLocalStorage (Templates, Recipes, ManifestAdapters, ToolchainDetectors)"]
        SCAF["scaffold/ (plan -> materialize -> validate -> commit)"]
        CHECK["project/check.ts [NEW] + add.ts + stack.ts"]
        INFO["info/ (Schema v5, cached compat)"]
        EXT["recipes/external.ts + data.ts"]
        ECO_SPI["ecosystem.ts (writeStagedFile, appendEnvSection, runProcess, resolveExecutable, ToolchainStatus)"]
    end

    CLI --> Core
    CLI --> MCP
    API --> Core
    API --> Ecosystems
    MCP --> API
    Ecosystems --> ECO_SPI
    SKILL -. guides agents .-> MCP
    SKILL -. guides agents .-> CLI
```

### 1.2 Boundary & Workspace Rules

1. **`discovery/` および `profiles/` への依存ゼロ:** `packages/core/src/discovery/**`、`packages/core/src/profiles/**`、および `apps/cli/src/discovery/**` はターゲットアーキテクチャに存在しません。
2. **CLI → Ecosystem の直接インポートゼロ:**
   - [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14) から `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` を削除し、`@zealakit/core/internal` 経由で公開される `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` を通じてプロジェクト名を検証します。
   - [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15) から `detectGoEnvironment` および `detectPythonEnvironment` の直接インポートを削除し、`@zealakit/core/ecosystem` 経由で `Registry` にエコシステムごとの `ToolchainDetector` を登録し、core から `detectToolchain(ecosystem, options)` を呼び出します。
   - [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92) のハードコードされた `node`/`go` 分岐を削除し、`ECOSYSTEMS`（`"node" | "go" | "python"`）に対して `--ecosystem` を検証します。
3. **Workspace と `tsconfig.json` の整合:**
   - ルートの [tsconfig.json](../../../tsconfig.json) の `references` に `"apps/mcp"`、`"tests"`、`"scripts"`、および `"monitor"` を追加するか、`pnpm-workspace.yaml` が `packages/*` と `apps/*` のみをスコープとする理由を明示的に文書化します（`apps/api` と `apps/mcp` がマニフェストなしで `apps/*` に一致しないよう、最小限のプライベート `"package.json"` を追加するか、`pnpm-workspace.yaml` を `packages/*` と `apps/cli` に制限します）。
   - [package.json](../../../package.json#L118) から誤解を招くルートの `"types"` を削除します（`"."` は CLI バイナリを実行するため、`"types"` は厳密に `exports["./api"]` 内に保持します）。

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| スコープ | 正確なパス | ファイル数 |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**`（`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`） | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` および `constants/index.ts`:**
   - `ui-frameworks.ts` から `DEFAULT_UI_FRAMEWORK_PREFERENCE` および `DefaultUiFrameworkPreference` を削除し、`UI_FRAMEWORKS` と `UiFramework` は保持します。
   - `constants/index.ts` には `ecosystems.js`、`recipe-categories.js`、`scopes.js`、および `ui-frameworks.js` のみを保持します。
2. **`packages/core/src/types.ts`:**
   - `RecipeProfile` / `TemplateProfile` のインポート、`TemplateConfig.discovery`、`TemplateConfig.discoverable`、および `RecipeConfig.discovery` を削除します。
3. **`packages/core/src/client.ts`、`packages/core/src/index.ts`、および `apps/api/src/index.ts`:**
   - `DiscoveryQuery`、`Zealakit.discovery`、`ZealakitApiError`、`unwrap()`、およびすべての `./discovery/api/index.js` + `DiscoveryAnswers` エクスポートを削除します。
   - `ScaffoldValidationError`、`ScaffoldCommitError`、`ExitCode`、`metadata`、`scaffold`、`project` は保持します。
4. **`packages/core/src/internal.ts`:**
   - Discovery 定数（`API_TRAFFIC_EXPECTATIONS`、`BackendFramework`、`BackendRuntime`、`CAPABILITIES`、`DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`、`PROJECT_TYPES`）、`./discovery/api/index.js` エクスポート、`./discovery/index.js` エクスポート、`./profiles/index.js` エクスポート、および `getCapabilityMetadata` / `getProjectTypeMetadata` を削除します。
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - `INFO_SCHEMA_VERSION = 5 as const` に引き上げます。
   - `CliUsageMetadata.discover`、`ProjectTypeMetadata`、`CapabilityMetadata`、`TemplateMetadata.discovery`、`RecipeMetadata.discovery`、`InfoFilter.{projectType,capability,discovery}`、`InfoData.{projectTypes,capabilities}`、および対応するフィルター/クエリ関数を削除します。
6. **エコシステムレジストリ（46 ファイル）:**
   - 以下のファイルから `discovery: { ... }` / `discoverable: false` プロパティを削除します:
     - `packages/ecosystem-node/src/registry/templates.ts`（9 テンプレート）+ `packages/ecosystem-node/src/registry/recipes/*.ts` の 28 レシピファイル（`oxc.ts`、`hookform-zod.ts`、`vee-validate-zod.ts` の `hint` と、`docs.ts` の `writeDocsProfile` は保持）。
     - `packages/ecosystem-go/src/registry/templates.ts`（3 テンプレート）+ `packages/ecosystem-go/src/registry/recipes/*.ts` の 9 レシピファイル（`docs-go.ts` の `writeDocsProfile` は保持）。
     - `packages/ecosystem-python/src/registry/templates.ts`（`fastapi-api` と `python-worker` の `discoverable: false`）+ `packages/ecosystem-python/src/registry/recipes/*.ts` の 6 レシピファイル（`docs-python.ts` の `writeDocsProfile` は保持）。
7. **CLI（`apps/cli/src/`）:**
   - `index.ts`: `validateProfiles()` 起動ブロック、`registerDiscoveryCommands`、`--discover`、`--project-type`、`--capability` を削除し、root/create/info の説明を更新します。
   - `create.ts`: `--discover`、`runDiscoveryQuery`、`DiscoverySessionDraft`、`recordDiscoverySession`、および `session.feedback` を削除します。`--discover` が渡された場合の明示的な拒否を維持するか、`CHANGELOG.md` に削除を記録します。
   - `prompts.ts`: `promptCreationMode()` と `runDiscoveryPrompts` を削除し、`runInteractivePrompts()` は手動のテンプレート/レシピ選択から直接 `Promise<ScaffoldConfig | null>` を返すようにします。
   - `options.ts`、`stack.ts`、`info.ts`: `discover`、`projectType`、`capability` オプションとフォーマット分岐を削除します。
8. **MCP、スクリプト、テスト、ドキュメント:**
   - `apps/mcp/src/server.ts`: `ZealakitApiError`、`list_templates.inputSchema.properties.discovery`、および `recommend` ツール（`check` `[NEW]` に置換）を削除します。
   - `scripts/test-e2e-pack.ts`: 2 つの `create --discover --json` スモークケース（L211–260）を `create --dry-run --json`、`create --json`、および `check --json` スモークケースに置き換えます。
   - `schema/info.schema.json`: `projectTypes` と `capabilities` を削除します。
   - 部分的にテストを行っている 15 のテストファイル（`contract-cli`、`contract-schemas`、`create-json`、`cli-exit-codes`、`api-go-consumer`、`api-node-consumer`、`api-public-exports`、`info-json`、`info-query`、`info`、`mcp`、`go-recipes`、`oxc-recipe`、`vite-svelte`、`tests/integration/external-consumer/consumer.mjs`）を編集し、`tests/fixtures/help/{root,create,info}.txt` を再生成します。
   - `README.md`、`README_VI.md`、`README_CN.md`、`README_DEV.md`、`AGENTS.md`、`docs/{mcp,programmatic-api,stability}.md`、`docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`、`.agents/rules/zealakit.mdc`、`.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]` を更新し、`CHANGELOG.md` に `## Breaking` セクションを追加します。

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts`（`DOCS_PROFILE_FILE`、`DocsProfile`、`buildDocsProfile`、`writeDocsProfile`、`copyDocsChecker`）
- `.agents/skills/repo-docs/**` および `scripts/sync-shared-skills.ts`
- `recipes/{node/docs,go/docs-go,python/docs-python}` の `writeDocsProfile` 呼び出し
- `monitor/*`（`discoverManifests` 依存関係スキャナー）
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- `oxc.ts`、`hookform-zod.ts`、および `vee-validate-zod.ts` のレシピ `hint: "Recommended"`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json`（`schemaVersion: 1`）およびスタック `zealakit.json`（`schemaVersion: 2`）は変更されず 100% 読み取り可能であり、既存の `v1.0.0-beta.4` / `v1.0.0-beta.5` プロジェクトは `add`、`check`、`doctor`、および `outdated` で引き続き動作します。
- `INFO_SCHEMA_VERSION` は `4` → `5` へクリーンにインクリメントされ、`CHANGELOG.md` と `docs/stability.md` に `discovery`、`--discover`、`recommend`、`ZealakitApiError`、および `info` v4 discovery フィールドの破壊的削除が記録されます。

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

`packages/core/src/project/check.ts` `[NEW]` を作成します（`packages/core/src/project/checks.ts` は薄い互換性再エクスポートとして保持するか、呼び出し元をクリーンに移行します）。デフォルトでは**読み取り専用かつオフライン**で実行され（一時ディレクトリステージングなし、ネットワーク呼び出しなし、パッケージマネージャーのインストールなし）、`--fix` または `--trust-external` が明示的に要求された場合のみ変更を行います。

```typescript
// packages/core/src/project/check.ts [NEW]
export type DiagnosticSeverity = "error" | "warn" | "info";

export type CheckCategory =
  | "manifest"
  | "layout"
  | "agent-skills"
  | "dependencies"
  | "env"
  | "toolchain";

export type StructureDiagnostic = {
  code: string;
  category: CheckCategory;
  severity: DiagnosticSeverity;
  rule: string;
  path?: string;
  message: string;
  fixHint?: string;
  autoFixable: boolean;
};

export type CheckSummary = {
  errors: number;
  warnings: number;
  info: number;
  autoFixable: number;
};

export type AppliedStructureFix = {
  code: string;
  path?: string;
  action: string;
};

export type ProjectCheckReport = {
  schemaVersion: 1;
  ok: boolean;
  dir: string;
  isZealakitProject: boolean;
  strict: boolean;
  manifest?: {
    template: string;
    ecosystem: EcosystemId;
    kitVersion: string;
    recipes: string[];
  };
  summary: CheckSummary;
  diagnostics: StructureDiagnostic[];
  appliedFixes?: AppliedStructureFix[];
};

export type CheckProjectOptions = {
  strict?: boolean;
  fix?: boolean;
  force?: boolean;
  installCommand?: string;
};
```

`packages/core/src/types.ts` における `TemplateConfig` および `RecipeConfig` のオプションの宣言的ルール:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

省略された場合、ルールはテンプレートディレクトリ、レシピの `shared/` + `overlays/<overlayId>/`、`scaffold/agent-entry.md`、`.agents/skills/*`、マニフェストの dependencies/scripts、および `.env.example` から自動的に導出されます。

### 3.2 Deterministic Rule Catalog

| コード | カテゴリ | デフォルト重要度 | チェックロジック | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | `zealakit.json`（v1）と stack v2 のいずれも存在しない場合、`isZealakitProject: false` を返します。 | `false` | `schema/zealakit.schema.json` に準拠した `zealakit.json` を初期化または復元します。 |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` が JSON またはスキーマチェックに失敗しました。 | `false` | `zealakit.json` で報告された無効なフィールドを修正します。 |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` がアクティブなレジストリに存在しません。 | `false` | `zealakit` をアップグレードするか、`zealakit.json` の `template` id を確認します。 |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | `manifest.recipes` 内のレシピ id が登録されていません（組み込みまたはロード済み外部レシピ）。 | `false` | 外部レシピの場合は `--trust-external` を渡すか、`zealakit` をアップグレードします。 |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`。 | `false` | インストール済みの `zealakit` を `>= <kitVersion>` にアップグレードします。 |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | `externalRecipes` 内の `github:` エントリに `sha` がありません。 | `false` | 再適用するか、`zealakit.json` でコミット `sha` を固定します。 |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | 漏洩した `overlays/`、`shared/`、`scaffold/`、または不要な `pnpm-workspace.yaml` の存在。 | `false` | 漏洩したキットメタデータパス `<path>` を削除します。 |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` かつトップレベルの `src/` が存在します（例: `nuxt`）。 | `false` | ファイルを `src/` から `<srcDir>/` に移動し、`src/` を削除します。 |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | プロジェクト内の任意のシンボリックリンクが `fs.realpathSync(root)` の外部に解決されます。 | `false` | 外部を指すシンボリックリンク `<path>` をルート内のターゲットまたは実ファイルに置換します。 |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | 期待されるレシピファイルが欠落しています（ルートおよびネストされた `_gitignore` → `.gitignore` の両方を正規化）。 | `false` | `zealakit add <recipe> --overwrite-files` または手動コピーで `<path>` を復元します。 |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | テンプレート/レシピの `structure.requiredFiles`、`requiredDirs`、または `forbiddenPaths` への違反。 | `false` | テンプレート/レシピの構造契約に従って `<path>` を作成/削除します。 |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | `.agents` なしで `.cursor` が存在するか、`.agents` がルート内の実ディレクトリではありません。 | `false` | `.agents/` ディレクトリを作成し、`.cursor -> .agents` を再リンクします。 |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` が欠落、シンボリックリンクではない、ターゲット `!== ".agents"`、または `realRoot` 外に解決されます。 | `true` | `zealakit check --fix` または `ln -sfn .agents .cursor` を実行します。 |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | テンプレート/レシピがエージェントドキュメントを期待しているのに `AGENTS.md` または `CLAUDE.md` が欠落しています。 | `false` | テンプレートから `AGENTS.md` / `CLAUDE.md` を復元します。 |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | `<recipe>/scaffold/agent-entry.md` の非空行が `AGENTS.md` / `CLAUDE.md` から欠落しています。 | `true` | `zealakit check --fix` を実行して欠落しているレシピエントリを `<doc>` に挿入します。 |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | テンプレート/レシピの `.agents/skills/<name>/SKILL.md` がプロジェクトの `.agents/skills/` から欠落しています。 | `true` | `zealakit check --fix` を実行してスキル `<name>` を復元します。 |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | `docs`/`docs-go`/`docs-python` が適用されているが、`.agents/skills/repo-docs/profile.json` または `scripts/check-docs.mjs` が欠落/無効です。 | `true` | `zealakit check --fix` を実行して `scripts/check-docs.mjs` を復元 / `profile.json` を修正します。 |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | エコシステムマニフェスト（`package.json`、`go.mod`、または `pyproject.toml`）が欠落しています。 | `false` | 欠落しているマニフェスト `<path>` を復元します。 |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | 適用済みレシピで宣言された依存関係が `package.json` / `go.mod` / `pyproject.toml` から欠落しています。 | `false` | `<manifestPath>` に `<pkg>`（`<range>`）を追加するか、`zealakit add` を実行します。 |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | 適用済みレシピで宣言されたスクリプトが `package.json` から欠落しています。 | `false` | `package.json` にスクリプト `<name>` を追加します。 |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | `node_modules` / `go.sum` / `.venv` が欠落しています（`adapter.dependencyStatus` 経由）。 | `false` | `<pm> install` / `go mod tidy` / `uv sync` を実行します。 |
| `ENV_FILE_MISSING` | `env` | `warn` | `.env.example` は存在しますが、`.env` が存在しません。 | `false` | `cp .env.example .env` を実行してシークレットを入力します。 |
| `ENV_KEY_MISSING` | `env` | `warn` | `.env.example`（または `structure.requiredEnvKeys`）で宣言されたキーが `.env`（または `.env.example`）から欠落しています。 | `false` | `.env` に `<KEY>=` を追加します（実際のシークレットは絶対にコミットしないでください）。 |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` は `autoFixable === true` の修正**のみ**を実行します:

1. `AGENT_CURSOR_SYMLINK_INVALID`: `ensureCursorAgentsSymlink(root)` を呼び出します（最初に `.agents` がルート内の実ディレクトリであることを検証し、`EPERM`/`EACCES` 発生時は Windows 開発者モードのヒントを報告します）。
2. `AGENT_ENTRY_MISSING`: `insertAgentEntry()`（コールバック置換 + CRLF 正規化を使用）を呼び出し、欠落している `scaffold/agent-entry.md` の行を既存の `AGENTS.md` / `CLAUDE.md` に追記します。
3. `AGENT_SKILL_MISSING`: 書き込み前に `assertStagingRealPath` 安全性チェックを使用して、キットのテンプレート/レシピソースから欠落している `.agents/skills/<name>/` ディレクトリをコピーします。
4. `AGENT_DOCS_PROFILE_INVALID`: `copyDocsChecker(root)` 経由で欠落している `scripts/check-docs.mjs` をコピーします（ユーザーがカスタマイズした `profile.json` は絶対に上書きしません）。

**安全ガード:** ターゲットがダーティな git ワークツリー内にある場合（`git status --porcelain` が空でない場合）、`--force` が渡されない限り `--fix` は変更を拒否します。修正の適用後、`summary` と `ok` に修正後の状態が反映されるよう `checkProject` が再実行されます。

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **コマンド（`apps/cli/src/check.ts` `[NEW]`）:** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - 単一プロジェクト（`zealakit.json` v1）およびスタックワークスペース（`zealakit.json` v2）をサポートし、`stack` 内のすべてのメンバーをチェックする（`stack: Record<string, ProjectCheckReport>` を返す）か、`--app <name>` でフィルタリングします。
  - **終了コード:** `ok === true` の場合は `0`（`isZealakitProject === false` の場合、`check` は `severity: "error"` の `MANIFEST_MISSING` を出力するため、`ok === false` となり終了コードは `3` になります）、`summary.errors > 0` または（`strict && summary.warnings > 0`）の場合は `3`、無効なフラグ/不明な `--app` の場合は `2`、内部エラーの場合は `1`。
- **`zealakit doctor`（`apps/cli/src/doctor.ts`）との関係:**
  - `doctor` は**ローカルランタイムツールチェーン**（`node`、`go`、`python`）をチェックし、**さらに** Zealakit プロジェクト内にいる場合はアップグレードされた `checkProject` / スタックチェックを呼び出します（Zealakit プロジェクト外にいる場合、`doctor` は `MANIFEST_MISSING` で失敗せず、新規ワークステーションチェックとしての `doctor` の用途を維持します）。
  - `doctor.ts:55-64` の Node バージョン比較を修正し、`engines.node`（`>=22.12.0`）に対して完全な `major.minor.patch` を解析するようにします。
  - `schema/doctor.schema.json` を更新し、`project` 内に `python`、`stack`、およびオプションの `diagnostics: StructureDiagnostic[]` を含めます。

### 3.5 JSON Schema: `schema/check.schema.json` `[NEW]`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "zealakit check --json",
  "oneOf": [
    {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "schemaVersion",
        "ok",
        "dir",
        "isZealakitProject",
        "strict",
        "summary",
        "diagnostics"
      ],
      "properties": {
        "schemaVersion": { "const": 1 },
        "ok": { "type": "boolean" },
        "dir": { "type": "string" },
        "isZealakitProject": { "type": "boolean" },
        "strict": { "type": "boolean" },
        "manifest": {
          "type": "object",
          "required": ["template", "ecosystem", "kitVersion", "recipes"],
          "properties": {
            "template": { "type": "string" },
            "ecosystem": { "type": "string", "enum": ["node", "go", "python"] },
            "kitVersion": { "type": "string" },
            "recipes": { "type": "array", "items": { "type": "string" } }
          }
        },
        "summary": {
          "type": "object",
          "required": ["errors", "warnings", "info", "autoFixable"],
          "properties": {
            "errors": { "type": "integer", "minimum": 0 },
            "warnings": { "type": "integer", "minimum": 0 },
            "info": { "type": "integer", "minimum": 0 },
            "autoFixable": { "type": "integer", "minimum": 0 }
          }
        },
        "diagnostics": {
          "type": "array",
          "items": { "$ref": "#/definitions/diagnostic" }
        },
        "stack": {
          "type": "object",
          "additionalProperties": { "$ref": "#/definitions/memberReport" }
        },
        "appliedFixes": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["code", "action"],
            "properties": {
              "code": { "type": "string" },
              "path": { "type": "string" },
              "action": { "type": "string" }
            }
          }
        }
      }
    },
    {
      "type": "object",
      "additionalProperties": false,
      "required": ["ok", "error"],
      "properties": {
        "ok": { "const": false },
        "error": {
          "type": "object",
          "required": ["code", "messages"],
          "properties": {
            "code": { "type": "string", "enum": ["usage", "validation", "internal"] },
            "messages": { "type": "array", "items": { "type": "string" } }
          }
        }
      }
    }
  ],
  "definitions": {
    "diagnostic": {
      "type": "object",
      "required": ["code", "category", "severity", "rule", "message", "autoFixable"],
      "properties": {
        "code": { "type": "string" },
        "category": {
          "type": "string",
          "enum": ["manifest", "layout", "agent-skills", "dependencies", "env", "toolchain"]
        },
        "severity": { "type": "string", "enum": ["error", "warn", "info"] },
        "rule": { "type": "string" },
        "path": { "type": "string" },
        "message": { "type": "string" },
        "fixHint": { "type": "string" },
        "autoFixable": { "type": "boolean" }
      }
    },
    "memberReport": {
      "type": "object",
      "required": ["ok", "dir", "isZealakitProject", "summary", "diagnostics"],
      "properties": {
        "ok": { "type": "boolean" },
        "dir": { "type": "string" },
        "isZealakitProject": { "type": "boolean" },
        "summary": { "type": "object" },
        "diagnostics": {
          "type": "array",
          "items": { "$ref": "#/definitions/diagnostic" }
        }
      }
    }
  }
}
```

---

## 4. Consumer Agent Skill (`SKILL.md`), MCP Server & CLI `--json` Spec

### 4.1 Resolving the Skill Naming Collision

現在、`.agents/skills/zealakit/SKILL.md` は **Zealakit リポジトリ自体のメンテナンス**を文書化しています。衝突を起こさずにクリーンなコンシューマー向けスキルを配布するため、以下を実施します:

1. `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` にリネームし、[AGENTS.md](../../../AGENTS.md#L8-L9) および `.agents/rules/zealakit.mdc` の参照を更新します。
2. `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]` にコンシューマースキルを作成します:
   - ルートの [package.json](../../../package.json#L10-L33) の `"files"` に `"skills"` を追加します。
   - [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15) に `"userSkills": "skills"` を設定します。
   - `zealakit skill install [--dir <path>]`（`apps/cli/src/skill-commands.ts` `[NEW]`）を追加し、`skills/zealakit/` を `<dir>/.agents/skills/zealakit/` にコピーして `.cursor -> .agents` シンボリックリンクを安全に確保します。

### 4.2 `skills/zealakit/SKILL.md` `[NEW]` Operating Loop

```markdown
---
name: zealakit
description: >-
  Scaffold, extend, and verify Node/Go/Python projects with Zealakit using deterministic dry-run planning, gated execution, and structure compliance checks. Use when creating a project, adding recipes, or fixing zealakit.json / agent-skill / layout drift via MCP or CLI `--json`.
---

# Zealakit Agent Workflow

Follow this exact loop. Never guess template/recipe IDs or write without a plan.

## 0. Mandatory Pre-Flight Version Check & Upgrade

Before invoking any `zealakit` command (`create`, `add`, `check`, `doctor`, `outdated`, `info`), verify once per session that the installed `zealakit` CLI is up to date:

1. **Check Installed vs. Latest Version**:
   - Check the installed version with `zealakit --version` (or `./node_modules/.bin/zealakit --version` if installed locally; for ephemeral `npx` / `pnpm dlx` usage, prefer invoking `zealakit@<tag>` directly).
   - Compare against the npm registry using the project's package manager or global install tool: run `npm view zealakit dist-tags --json` (or `pnpm view zealakit dist-tags --json`) and match the release channel to the installed version (`beta` for `-beta.*`, `next` for other prereleases, or `latest` for stable—upgrading to `latest` if a stable release supersedes an installed prerelease within the same major). Fall back to `npm view zealakit version` / `pnpm view zealakit version` when querying `latest`.
   - If the registry check fails or times out (offline environment), log a brief warning and proceed with the currently installed version.
2. **Upgrade Policy**:
   - **Up to date**: Proceed immediately to Step 1.
   - **Newer patch / minor / pre-release within the same major** (e.g., `1.0.0-beta.5` -> `1.0.0-beta.6`, `1.0.0-beta.6` -> `1.0.0`, or `1.0.0` -> `1.1.0`): Upgrade automatically using the matching install method (`pnpm add -g zealakit@<tag>`, `npm i -g zealakit@<tag>`, updating local `devDependencies`, or running `npx -y zealakit@<tag>` / `pnpm dlx zealakit@<tag>` when invoked ephemerally), then verify with `zealakit --version`.
   - **Post-upgrade skill refresh**: After upgrading `zealakit`, if `.agents/skills/zealakit/` is already installed in the target workspace, refresh it via `zealakit skill install --force`.
   - **Newer major version** (e.g., `1.x` -> `2.x`): Do NOT upgrade blindly—inform the user of the major version jump and potential breaking changes, and ask for confirmation before upgrading.
3. **Once per Session**: Run this check once at the start of a task/session rather than repeating it on every subsequent `zealakit` call in the same turn. (If using `zealakit mcp` and upgrading mid-session, note that the host must restart the MCP server to pick up the new version.)

## 1. Inspect

- Existing project: read `zealakit.json` first; inspect drift with MCP `check` / `outdated` or `zealakit check --json`.
- New project: call MCP `list_templates` and `list_recipes` (or `zealakit info --json`) to discover valid IDs, `supportedScopes`, `uiFrameworks`, `conflicts`, and `dependsOn`.

## 2. Plan (Mandatory Dry-Run)

- New project: call MCP `plan` or `zealakit create <name> -t <template> -w <recipes> --dry-run --json`.
- Existing project: call MCP `add` (default `dryRun: true`) or `zealakit add <recipes> --dry-run --json`.
- Inspect `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`kind: "conflict"`).

## 3. Gate & Execute

- If `blockers.length > 0`, resolve configuration issues and re-plan; never force execution.
- Only execute (`create` with `confirm: true`, or `add` with `dryRun: false`) after user confirmation of the plan.
- Never pass `--trust-external` without explicit user approval for the exact external source/ref, and never pass `--overwrite-files` / `overwriteFiles: true` without user review of conflict diffs.

## 4. Verify

- Run MCP `check` (`strict: true` in CI) or `zealakit check --json` after every `create` or `add`.

## 5. Targeted Remediation

- If `summary.autoFixable > 0`, run `zealakit check --fix --json` (or MCP `check` with `fix: true`).
- For non-autoFixable diagnostics, apply the targeted edit from `fixHint` at `path`, then re-run `check --json`.

## 6. Stop Conditions

Stop immediately and report to the user when:

- A newer **major** version of `zealakit` is available and requires user confirmation before upgrading.
- Any `blockers` remain unresolved.
- Two remediation iterations fail to clear `summary.errors`.
- `zealakit add` reports a dirty git tree or user-edited `conflict` files.
- An external recipe requires uncached network trust (`--trust-external`).
```

### 4.3 Hardened MCP Server (`apps/mcp/src/server.ts`)

| ツール | 書き込み | 主要引数 | 動作と堅牢化 |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | `discovery` パラメータを削除し、未知のキーを除去します。 |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | `getRecipes` の前に未知のキーを除去します。 |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **`zealakit.scaffold.plan` の前に `resolveInsideRoot(root, config.projectName)` を呼び出し**、`../../etc` による `destinationExists` の探索を防止します。 |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | `confirm === true` および `resolveInsideRoot(root, config.projectName)` が必須です。 |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | デフォルトは `dryRun: true` で、`resolveInsideRoot` により制限されます。 |
| `check` `[NEW]` | `true`（`fix: true` の場合） | `projectDir?`, `strict?`, `fix?`, `force?` | デフォルトは `strict: false, fix: false` で、`resolveInsideRoot` により制限され、`zealakit.project.check` を実行します。 |
| `doctor` | `false` | `projectDir?` | `resolveInsideRoot` により制限されます。 |
| `outdated` | `false` | `projectDir?` | `resolveInsideRoot` により制限されます。 |

[apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts) における追加の MCP サーバー修正:

1. `resolveInsideRoot` のプレフィックスチェック（`L70`、`L79`）を修正: `rel.startsWith("..")` を `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)` に置換します（`..foo` が成功するようにするため）。
2. `resolveInsideRoot`（`L75-77`）での `root` ディレクトリ欠落を生の `ENOENT` ではなく `ToolError` で処理します。
3. `validateInputSchema`（`L270-301`）で `schema.properties` のキーのみを含む新しいオブジェクトを返すことで未知のプロパティを除去し、`args as never` キャスト（`L111`、`L126`）を排除します。
4. `handleMessage`（`L327-337`）で `message.jsonrpc === "2.0"` および `id` 型（`string | number | null`）を検証します。
5. `queue` Promise チェーン内の拒否をキャッチし（`L404-414`）、`options.input.on("error", ...)` をアタッチして、1 回の `EPIPE` でストリームが永久に詰まらないようにします。
6. チャンクごとに `Buffer.byteLength(buffer, "utf8")` を呼び出すのではなく、増分 `bufferBytes` カウンターを維持します（`L423`、`L440`）。
7. `initialize.instructions`（`L348`）から `root` の生のホストファイルシステムパスを除外します。

### 4.4 Standardized CLI `--json` Envelope

`apps/cli/src/json-output.ts` `[NEW]` を作成します:

```typescript
// apps/cli/src/json-output.ts [NEW]
export type JsonErrorCode = "usage" | "validation" | "internal";

export type JsonErrorEnvelope = {
  ok: false;
  error: {
    code: JsonErrorCode;
    messages: string[];
  };
};

export function emitJson(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

export function emitJsonError(code: JsonErrorCode, messages: string[]): void {
  emitJson({ ok: false, error: { code, messages } } satisfies JsonErrorEnvelope);
}
```

`create`、`add`、`stack`、`check` `[NEW]`、`outdated`、`info`、`recipe validate`、および `preset list` に適用されるルール:

- `--json` が渡された場合、プレーンテキストのエラーや警告は `stderr` に**一切**出力されず、すべての失敗は対応する `ExitCode`（`2` → `"usage"`、`3` → `"validation"`、`1` → `"internal"`）とともに `stdout` へ `emitJsonError(code, messages)` を呼び出します。
- [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493) を修正: `applyPreset` の_前に_ `--stack` の競合をチェックし、解決済みの `options`（`pm`、`install`、`git`、および `yes: json ? true : options.yes` を含む）を `runStackCreate` に渡し、[apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111) を修正して `ExitCode.INTERNAL` が `"validation"` ではなく `"internal"` を出力するようにします。
- `recipe validate --json` および `preset list --json` のエラーエンベロープを `{ ok: false, error: { code, messages } }` に統一します。

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **レジストリごとのアダプターとツールチェーン検出器（`packages/core/src/registry/catalog.ts`、`scaffold/manifest.ts`、`client.ts`）:**
   - `adapters: Map<EcosystemId, ManifestAdapter>` と `detectors: Map<EcosystemId, ToolchainDetector>` を `Registry` に移動します。
   - `clearRegistry()` は `templateMap`、`recipeMap`、`adapterMap`、および `detectorMap` をクリアします。
   - [client.ts](../../../packages/core/src/client.ts#L41-L45) の `ZealakitOptions.ecosystems` の JSDoc を更新し、`AsyncLocalStorage` によるインスタンス単位の分離を文書化します。
2. **エコシステムスコープのデフォルト（`packages/core/src/registry/catalog.ts:112-118`）:**
   - シグネチャを `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` に変更し、`ecosystem` が指定されている場合は `recipe.ecosystem === ecosystem` でフィルタリングします（または `plan.ts:88` で `template.ecosystem` から導出します）。
3. **未知のテンプレートガードと戻り値の一貫性:**
   - [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) および [validation/index.ts](../../../packages/core/src/validation/index.ts#L44) で、`getManifestAdapterForConfig` や `validateProjectName` を呼び出す前に `getTemplate(config.templateId)` が `undefined` の場合は検証エラーで早期リターンします。
   - [client.ts](../../../packages/core/src/client.ts#L226) で、`recipeIds: [...plan.config.recipeIds]` を返します（`DiscoveryApi` と一致させ、解決済みのデフォルト/依存関係を反映します）。
   - 未使用の `ScaffoldConfig.targetDir`（`types.ts:175`）と未使用の `requiredBy` Map（`resolve-recipes.ts:41,59-61`）を削除します。
   - `packages/core/src/scaffold/paths.ts` の `getPackageRoot()` と `getKitVersion()` を `JSON.parse` 周囲の `try/catch` で遅延解決し、不正な形式の祖先 `package.json` ファイルによってモジュールインポートがクラッシュしないようにします。
4. **変換、エージェントドキュメント、コミット、およびファイル安全性:**
   - `stringifyJsonDocument`（[transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)）: `undefined` の配列要素に対して `"null"` を出力し、値が `undefined` のオブジェクトエントリを省略し、`transform.json` でルートがプレーンオブジェクトであることを検証します。`transformSource` で `\r?\n` をサポートし、空の `marker: ""` を拒否します。
   - `insertAgentEntry`（[agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)）: コールバック置換 `(_, m) => \`\${m}\${block}\``（`$&`/`$1`の破損を防止）と`\r?\n` 見出しマッチャーを使用し、CRLF ファイルがエントリをサイレントにドロップしないようにします。
   - `commitStagedDirectory`（[commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)）および `directoryHasFiles`（[target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)）: `existsSync` ではなく `ENOENT` / `ENOTDIR` をキャッチする `lstatSync` でプローブします（宙吊りのシンボリックリンクと通常ファイルターゲットをクリーンに処理）。
   - `assertStagingRealPath`（[paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)）および [add.ts](../../../packages/core/src/project/add.ts#L393): 字句上の `root` ではなく `fs.realpathSync(root)` を比較します（macOS の `/var` → `/private/var` を修正）。
   - `_gitignore`（ルート + ネスト）および `vendor` / `TEMPLATE_SKIP_NAMES` ルールを、`inventory.ts`、`copy.ts`、および `check.ts` で使用する 1 つの共有ヘルパーに統合します。
   - `materialize`（[scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)）で、**各** `copyRecipe` の後に `assertStagingSymlinksSafe(targetDir)` を呼び出し、`copyDocsChecker` で宛先の `assertStagingRealPath` をチェックします。
   - `applyAddPlan` ロールバック（[add.ts](../../../packages/core/src/project/add.ts#L481-L490)）および `stack.ts:299` のクリーンアップを `try/catch` でラップし、非配列/プリミティブ要素に対して `readStackManifest`（`stack.ts:322-339`）を堅牢化し、プレーンオブジェクトのブラケットルックアップを `Object.hasOwn` / `Object.create(null)` に置き換えます（`add.ts`、`recipes/data.ts`、`stack.ts`、`outdated.ts`）。
   - `getInfo()` 呼び出しごとに `checkRecipeCompatibility` をキャッシュし（`info/queries.ts`）、`planAddRecipes`（`add.ts:226-232`）で `buildScaffoldPlan` を 1 回再利用します。

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

[packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) から以下の共有プリミティブをエクスポートし、`ecosystem-node`、`ecosystem-go`、`ecosystem-python` 全体の 3×/6× の重複を削除します:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - `resolveStagingPath(targetDir, relativePath)` を呼び出し、`fs.mkdirSync(dir, { recursive: true })` の**前に**最深の既存祖先に対して `assertStagingRealPath` を検証し、`assertStagingRealPath(targetDir, dir)` を検証し、`fs.writeFileSync` の**前に** `lstatSync(file)`（存在する場合はシンボリックリンクであってはならず、`assertStagingRealPath(targetDir, file)` に合格する必要がある）をチェックします。
2. **`appendEnvSection(targetDir, header, lines)`:**
   - `writeStagedFile` の安全性を使用して、`appendEnvExample`（`ecosystem-node`）および `appendEnvSection` の両コピー（`ecosystem-go`、`ecosystem-python`）を置き換える単一実装。
3. **`runProcess`、`resolveExecutable(name)`、および `ToolchainStatus`:**
   - `ToolchainStatus`、`resolveGoExecutable` → `resolveExecutable(name)`（Windows の PATH 引用符を除去し、拡張子のない POSIX スクリプトよりも `PATHEXT` 経由で `.cmd`/`.exe`/`.bat` を優先）、および `defaultRunCommand` → `runProcess`（Windows の `.cmd`/`.bat` を安全に処理し、stdout/stderr バッファーに上限を設け、子プロセスがパイプを開いたままにしてもタイムアウト時に即座に解決）を移行します。
   - `registerToolchainDetector(ecosystem, detector)` をエクスポートし、`doctor` がエコシステムパッケージを直接インポートせずに登録済み検出器をクエリできるようにします。
   - スポーン前に `ecosystem-node/src/manifest/adapter.ts` 内で `PackageManager`（`npm | pnpm | yarn | bun`）の実行時許可リストチェックを適用します。

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - `packages/ecosystem-python/src/toml.ts` の脆弱な行スキャンを、正確な読み取りのための本物の TOML パーサー（core/python ワークスペース依存関係の `smol-toml` または `@iarna/toml`）+ コメント保持型の外科的配列アップデーター（文字列抽出前に `#` コメントを除去し、最後の要素行のインライン閉じ `]` を処理し、`[project] # comment` とシングルクォート文字列をサポートし、CRLF を保持）に置き換えます。
  - `packages/ecosystem-python/src/manifest/adapter.ts:58-72` の `recipeRequirements` を修正し、競合検出と重複排除のために PEP 508 名 + ソート済み extras（`psycopg[binary]` 対 `psycopg[pool]`、大文字小文字を区別しない）を正規化します。
  - `packages/ecosystem-python/src/detect.ts` を、タイムアウトと Windows シムサポートを備えた `ToolchainStatus` + `issues[]` を返す非同期 DI `ToolchainDetector` にアップグレードします。
  - 3 つのエコシステムすべての `validateProjectName` で、Python の予約済みパッケージ名および Windows の予約済みデバイス名（`con`、`prn`、`aux`、`nul`、`com1`–`com9`、`lpt1`–`lpt9`）を拒否します。
- **Go (`packages/ecosystem-go/`):**
  - レシピ間の競合検出付きで `recipe.manifest.goModules` を読み取る `goManifestAdapter.planMerges(config)` を実装します。
  - `validateGoOutput`（`packages/ecosystem-go/src/validation/output.ts`）をアップグレードし、`go.mod` 内の必須 `goModules` およびエージェントドキュメント（`AGENTS.md` / `CLAUDE.md`）を検証します。
  - `version.ts:7-31` を修正: `GO_VERSION_RE`（`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`）をアンカー固定し、`extractGoVersionLabel` でプレリリース（`go1.24rc1`）を許可します。
  - `modulePathForProject`（`manifest/adapter.ts:24-26`）を修正し、`projectName` 内の任意の場所ではなく**最初の**パスセグメント内の `.`（`firstSegment.includes(".")`）をチェックするようにします。
  - `mergeGoSum`（`registry/recipes/shared.ts:45-48`）を修正し、`fs.readFileSync` の_前に_ `assertStagingRealPath` を呼び出すようにします。
  - `docker-go.ts` に `redis` サービスと `REDIS_URL` サポートを追加します。
- **Node (`packages/ecosystem-node/`):**
  - `postGenerate` の `package.json` 読み取り/解析/書き込みを `try/catch` でラップし（`ManifestAdapter` 契約に従って `{ status: "failed", message }` を返す）、semver 正規表現（`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`）をアンカー固定します。
  - `planPackageMerges`（`package-plan.ts:34-75`）に `dependencies` と `devDependencies` 間のクロスフィールド競合チェックを追加します。
  - `oxc.ts`、`biome.ts`、および `define.ts` で `isJsonObject` を用いて `JSON.parse` 出力を検証し、`define.ts` の変換でコールバック置換を使用します。

### 5.4 External Recipes, CLI Config & Monitor Security

1. **外部レシピ信頼ゲート（`apps/cli/src/{create,add,outdated,doctor,check}.ts`、`external.ts`、`packages/core/src/recipes/{external,data}.ts`）:**
   - 解析（`parseExternalSpec` + キャッシュヒットチェック）をネットワーク取得/tar 展開（`resolveExternalRecipe`）から分離します。
   - キャッシュされていない `github:` 指定が存在する場合のみ、非対話型/`--json` 実行では `--trust-external` を必須とし、対話型では `fetch` や `tar` を呼び出す**前に** `create.ts` と `add.ts` の**両方**で `initialValue: false` を指定してプロンプトを表示します。
   - `zealakit outdated` と `zealakit check` に `--trust-external` フラグを追加します（キャッシュされていない `github:` 指定を暗黙的に取得しないようにします）。
   - `external.ts`: `GITHUB_NAME` 内の `.` と `..` を拒否し、`maxArchiveBytes` で中断するハードバイトカウンター付きで `response.body` をストリーム処理し（チャンク OOM DoS を防止）、`tar -tzf` 内の `p`、`b`、`c`、`s` tar エントリと改行を拒否し、`tar -xzf` に `--no-same-permissions --no-same-owner` を渡し、`isExternalRecipeSpec` で Windows パスを認識します。
   - `apps/cli/src/external.ts`: 競合するレシピを返却リスト（`L53`）にプッシュせず、重複する外部レシピ ID を拒否します。
   - `packages/core/src/recipes/data.ts`: 外部 Python レシピに対する PEP 508 URL/VCS/`file://` ブロック、および外部 Go レシピに対する `go.mod` ディレクティブ/replace インジェクションブロックを追加します。
2. **プロジェクト設定の `install` ガードとプリセット修正（`apps/cli/src/presets.ts`、`create.ts`）:**
   - CLI で `--install` / `--git` が明示的に渡されない限り、非対話型実行中はプロジェクトローカルの `./zealakit.config.json`（`defaults` またはプロジェクトプリセット）からの `install: true` および `git: true` を無視します。
   - `readConfigFile`（`presets.ts:51-58`）で、`fs.readFileSync`（`EPERM`/`EACCES`）エラーを `JSON.parse` エラーから分離し、プレーンオブジェクトではない JSON ルートを拒否します。
   - `defaults.pm` と並んで `defaults.packageManager` をサポートし、`removePreset` では `writeUserPresets` が成功した_後_にのみレガシーな `presets.json` を削除します。
3. **Monitor サーバーと UI（`monitor/server.ts`、`monitor/index.html`）:**
   - `POST /api/refresh` で `isAllowedMutationRequest(req)` を必須とし（CSRF 保護）、`content-type` チェックを厳格化します（`=== "application/json"` または `application/json; charset=utf-8`）。
   - `GET /api/versions?name=` でパッケージ名を検証し（npm 命名正規表現、`..` / パストラバーサルを拒否）、`registryCache` サイズに上限を設けます（LRU / 最大 500 エントリ）。
   - マニフェスト全体で最初のマニフェストのベースラインをキャッシュするのではなく、`(package, declaredVersion)` キーごとに `latestPatch` / `latestMinor` を計算します。
   - 一括更新失敗時にレシピ `.ts` ファイルをバックアップしてロールバックし、レシピ `.ts` 編集に対して `lockfileSynced: true` を設定せず、インメモリ変更ミューテックスロックを追加し、検証/ボディサイズエラーに対して `500` ではなく HTTP `400` / `413` を返します。
   - npm 取得に `AbortSignal.timeout(10_000)` + 同時実行数制限（8）を追加し、Pico CSS に SRI `integrity` + `Content-Security-Policy` を追加し、スコープ付き `npmjs.com` リンク（`@scope/pkg`）を修正し、古い `Biome` AI プロンプトを `Oxlint + Oxfmt` + Python エコシステムパッケージに更新します。

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| 項目 | ファイル | 正確な修正 |
| :-- | :-- | :-- |
| バージョン整合 | `package.json:3`, `CHANGELOG.md` | `version` を `1.0.0-beta.6` に引き上げ、`1.0.0-beta.5` / `1.0.0-beta.6` リリースノートを追加し、古い `pnpm fmt` を `pnpm format` に置換します。 |
| ルート `types` バグ | `package.json:118` | トップレベルの `"types": "./dist/types/apps/api/src/index.d.ts"` を削除します（`types` は `exports["./api"].types` 配下に維持）。 |
| Tarball 肥大化と files | `package.json:10-33`, `.npmignore` | `"skills"` と `"!dist/**/*.map"` を `files` に追加し（約 1.72 MB 削減）、`.npmignore` の除外設定を `package.json` と同期します。 |
| Dotfiles `.gitignore` | `.gitignore:18` | `/templates/*/_gitignore` → `/templates/**/_gitignore` に変更し、中断された `pnpm pack` が 2 階層テンプレートディレクトリにダーティファイルを残さないようにします。 |
| Pack スモークガード | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | 古い `^src\/` チェックを `^(apps\|packages\|scripts\|tests\|monitor)\/` に置換し、`check-exports.ts` でシングルクォートと `export ... from` インポートをサポートします。 |
| Dist-tag 一貫性 | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | `"next"` にフォールバックする正確なプレリリース正規表現 `/-(alpha\|beta\|rc\|next)\./i` を共有します。 |
| Dockerfile 固定 | `recipes/python/docker-python/overlays/*/Dockerfile:3` | `:latest` ではなく `ghcr.io/astral-sh/uv:<version>` を固定し、Nuxt が `22.22+` を要求する箇所で Node Dockerfile を整合させます。 |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** §3.5 で定義。
- **`schema/discovery-response.schema.json`:** 削除。
- **`schema/info.schema.json`:** `INFO_SCHEMA_VERSION = 5` に更新（`projectTypes` と `capabilities` を削除）。
- **`schema/outdated.schema.json`:** `entries[].field` enum を `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]` に拡張。
- **`schema/recipe.schema.json`:** `"npm"` および `"go"` と並んで `"python"` マニフェストスキーマを追加。
- **`schema/doctor.schema.json`:** オプションの `"python"`（`PythonEnvironmentReport`）、`"stack"`、および `project.diagnostics`（`StructureDiagnostic[]`）を追加。
- **`schema/create-result.schema.json`:** `postGenerate.packageManager` が Go/Python（`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`）を反映できるようにします。

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - トップレベルの `permissions: { contents: read }` を追加します。
  - すべての GitHub Actions（`checkout`、`setup-node`、`setup-go`、`setup-python`、`pnpm/action-setup`）を不変のコミット SHA に固定します。
  - Python + `uv` セットアップを追加し、`pnpm test:go` と並行して `pnpm test:python` を実行します。
  - 重複した `quick` 対 `test` テスト実行を排除し、自動 PR チェックが必要な場合は `main` への `pull_request` トリガー（`workflow_dispatch` と併用）の追加を検討します。
- **`.github/workflows/publish.yml`:**
  - パブリッシュ前に `pnpm check:exports`、`pnpm check:skills`、`pnpm docs:check`、`pnpm test:go`、および `pnpm test:python` を追加し、3 つの冗長な `pnpm build` 実行を削除し、アクションの SHA を固定します。
- **テストハーネスと Python カバレッジ:**
  - CLI ユニットテストで `HOME` と `XDG_CONFIG_HOME` を分離します（また、`preset --help` スナップショットがホストの `XDG_CONFIG_HOME` に依存しないよう、`contract-cli.test.ts` で明示的な `--config` / 一時環境を渡します）。
  - `tests/scaffold/matrix.test.ts`、`tests/unit/api-public-exports.test.ts`、`tests/unit/contract-schemas.test.ts`（`outdated`、`check`、`doctor`、`recipe.json` を含む）、`scripts/test-e2e-pack.ts`、`tests/integration/external-consumer/consumer.mjs`、および `tests/fixtures/projects/` に Python テンプレート/レシピ（`fastapi-api`、`python-worker`）を追加します。
  - 新規テストファイル `[NEW]` を追加: `tests/unit/project-check.test.ts`（構造エンジン + `--strict` + `--fix`）、`tests/unit/external-trust-gate.test.ts`（確認前のネットワーク/tar 呼び出しゼロを検証）、`tests/unit/python-toml.test.ts`（複数行 `]`、`#` コメント、extras、CRLF）、および `tests/unit/registry-isolation.test.ts`。
- **ドキュメント同期チェックリスト:** `README.md`、`README_VI.md`、`README_CN.md`、`README_DEV.md`、`AGENTS.md`、`CHANGELOG.md`、`docs/mcp.md`、`docs/programmatic-api.md`、`docs/release.md`、`docs/stability.md`、`.agents/rules/zealakit.mdc`、および `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]` を更新します。

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **削除:** `packages/core/src/discovery/**`、`packages/core/src/profiles/**`、`apps/cli/src/discovery/**`、18 の Discovery 定数ファイル、`schema/discovery-response.schema.json`、`docs/discovery-json-api.md`、`docs/internal/discovery-review.md`、`tests/fixtures/help/discovery.txt`、および 16 の Discovery ユニットテスト。
- **編集:** core（`types.ts`、`client.ts`、`index.ts`、`internal.ts`、`info/*`）、全 46 のエコシステムレジストリファイル、CLI（`index`、`create`、`prompts`、`options`、`stack`、`info`）、`apps/api/src/index.ts`、`apps/mcp/src/server.ts`、`schema/info.schema.json`、および 15 の部分テストファイル + ヘルプスナップショットから `discovery` を除去します。
- **P0 セキュリティおよびデータ損失修正:**
  - ネットワーク/`tar` 前の外部レシピ信頼ゲート（`create.ts`、`add.ts`、`outdated.ts`、`core/recipes/{external,data}.ts`、`apps/cli/src/external.ts`）。
  - 信頼されていない `./zealakit.config.json` の `install` ガード（`presets.ts`、`create.ts`）+ `EPERM` エラー分離。
  - MCP `plan` パス制限 + `..foo` 修正 + 入力除去 + `queue` 復旧（`apps/mcp/src/server.ts`）。
  - Python TOML パーサー/エディター修正（`packages/ecosystem-python/src/toml.ts`、`manifest/adapter.ts`）。
  - ルート `package.json`（`types`、`version`、`!dist/**/*.map`）、`.gitignore`（`/templates/**/_gitignore`）。
- **検証ゲート:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`（全 10 tsconfig）
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit`（分離された `HOME`/`XDG_CONFIG_HOME` を使用）

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **追加 / アップグレード:**
  - `packages/core/src/project/check.ts` `[NEW]`、`apps/cli/src/check.ts` `[NEW]`、`schema/check.schema.json` `[NEW]` を実装し、`apps/cli/src/doctor.ts` をアップグレードします（Node semver minor/patch 修正を含む）。
  - `adapters` と `detectors` を `Registry`（`packages/core/src/registry/catalog.ts`、`scaffold/manifest.ts`）に移動し、`withDefaultRecipes` を `ecosystem` でフィルタリングします。
  - 共有 `@zealakit/core/ecosystem` ヘルパー（`writeStagedFile`、`appendEnvSection`、`runProcess`、`resolveExecutable`、`ToolchainStatus`）を抽出し、エコシステムパッケージからの CLI 直接インポートを削除します。
  - `goManifestAdapter.planMerges()`、Go プレリリースバージョン修正、`docker-go.ts` Redis、Node `postGenerate` エラー処理、`stringifyJsonDocument` `undefined` 修正、`insertAgentEntry` CRLF/`$` 修正、`commit.ts` 宙吊りシンボリックリンク修正、`getInfo()` 互換性キャッシュを実装し、`schema/{outdated,recipe,doctor,create-result}.schema.json` を同期します。
  - `tests/scaffold/matrix.test.ts`、`api-public-exports.test.ts`、`contract-schemas.test.ts`、および `tests/unit/project-check.test.ts` `[NEW]` 全体に Python パリティを追加します。
- **検証ゲート:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **追加 / アップグレード:**
  - `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` にリネームします。
  - `skills/zealakit/SKILL.md` `[NEW]`、`skills/zealakit/reference.md` `[NEW]`、および `zealakit skill install`（`apps/cli/src/skill-commands.ts` `[NEW]`）を作成し、MCP `check` `[NEW]` ツールを追加します。
  - `apps/cli/src/json-output.ts` `[NEW]` 経由で CLI `--json` 出力を標準化し、`create --stack --json` を修正します。
  - `monitor/server.ts` + `monitor/index.html` を堅牢化します（`/api/refresh` の CSRF、`/api/versions` 検証 + 有界キャッシュ、マニフェストごとのターゲット、レシピ `.ts` ロールバック、同時実行ロック、SRI/CSP、Oxlint/Python プロンプト）。
  - `.github/workflows/{ci,publish}.yml`、`scripts/{publish,test-e2e-pack}.ts`、`tests/integration/external-consumer/consumer.mjs`、Python Dockerfile 固定、および完全なドキュメント同期（`README*.md`、`README_DEV.md`、`AGENTS.md`、`CHANGELOG.md`、`docs/*.md`）を更新します。
- **検証ゲート（フルリリーススイート）:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
