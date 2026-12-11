# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit は CLI を呼び出さずに TypeScript から利用できます。この API は、CLI が使用するのと同じレジストリ、メタデータクエリ層、スキャフォールドパイプライン、および構造準拠チェッカーに対する薄いファサードです。

**配布:** npm パッケージ `zealakit` は CLI と並んで `zealakit/api` サブパス（ESM、型定義同梱）として API を提供します。このリポジトリ内では、同じコードが `@zealakit/core` と `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python` に対応します。

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- ターミナル、TTY、`@clack/prompts`、および `process.exit` は関与しません。

## Register ecosystems

登録は明示的かつ安全です。`createZealakit` はエコシステムパッケージを動的にインポートしません。必要なエコシステムのみを使用してください。

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

3 つのエコシステムすべて:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- 重複したエコシステム ID や不明なエコシステム ID は、登録の副作用が発生する前に例外をスローします。
- 各 `createZealakit()` 呼び出しは独立した `Registry` インスタンス（`AsyncLocalStorage` でスコープ管理）を作成するため、異なるエコシステムを持つ複数のインスタンス間で状態が漏れることはありません。

## Metadata

すべての結果は決定論的な順序を持つ独立したスナップショットです。

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();
```

## Scaffold plan (read-only)

```ts
const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

if (plan.blockers.length > 0) {
  // report plan.blockers / plan.checks / plan.packages
}
```

プランニングではファイルへの書き込みやディレクトリの作成は一切行われません。

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- マニフェストのマージ、`.cursor → .agents`、生成出力の検証を含め、CLI と同じ staging → validate → atomic commit パイプラインを実行します。
- 書き込み前に、無効な設定や空でない出力先ディレクトリ（非対話型 `yes` セマンティクス）を拒否します。
- 結果内の `recipeIds` は、プランで解決された recipe セットと一致します。

### Multi-app stacks (`monorepo` and `polyrepo`)

```ts
const stackPlan = zealakit.scaffold.planStack(
  {
    projectName: "shop",
    mode: "polyrepo", // or "monorepo" (default)
    members: [
      { name: "web", templateId: "next", recipeIds: ["oxc"] },
      { name: "api", templateId: "gin-api", recipeIds: [] },
    ],
  },
  { cwd: "/tmp/work" },
);

if (stackPlan.blockers.length === 0) {
  const stackResult = await zealakit.scaffold.createStack(
    {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "next", recipeIds: ["oxc"] },
        { name: "api", templateId: "gin-api", recipeIds: [] },
      ],
    },
    { cwd: "/tmp/work" },
  );
  console.log(stackResult.members.map((m) => m.outputDirectory));
}
```

## Errors

| エラー | 発生元 |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | 無効な設定、空でないターゲット、プラン/出力の検証 |
| `ScaffoldCommitError` (エラーオブジェクト上のバックアップ/一時パス) | ファイルシステム/コミットの失敗 |

プログラマティック API では終了コードは使用されません。

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` は構造、エージェントドキュメント/skill、マニフェスト/依存関係、および `.env` の準拠検証をオフラインで実行し、構造化された `ProjectCheckReport`（`schemaVersion: 1`、`ok`、`summary`、`diagnostics`、`appliedFixes?`）を返します。

## Stability

`zealakit/api` は [stability.ja-JP.md](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) に準拠しています。ランタイムのエクスポート一覧は `tests/unit/api-public-exports.test.ts` によってロックされており、パックされた tarball は `pnpm test:pack` によってインストール、実行、型チェックされます。
