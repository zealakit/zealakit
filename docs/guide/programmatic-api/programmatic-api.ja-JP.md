# プログラマティック API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

TypeScript から直接 Zealakit を使います（Node.js 22.12+。TTY/`@clack/prompts`/`process.exit` は不要）。npm package `zealakit` は、型を同梱した ESM API を **`zealakit/api`** として出荷し、CLI と同じレジストリ、メタデータ、スキャフォールド、準拠パイプラインを包みます。

この repo 内では、API は `@zealakit/core` と 5 つのエコシステムモジュールすべて（`node`、`go`、`python`、`rust`、`godot`）を再エクスポートします。

## エコシステムを登録する

登録は明示的です。`createZealakit` はエコシステムを動的 import しません。各呼び出しは隔離された `Registry`（`AsyncLocalStorage`）を作るので、別インスタンスが状態を漏らすことはありません。

```ts
import {
  createZealakit,
  goEcosystem,
  godotEcosystem,
  nodeEcosystem,
  pythonEcosystem,
  rustEcosystem,
} from "zealakit/api";

const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem, godotEcosystem],
});
```

重複または未知のエコシステム id は、副作用の前に例外を投げます。

## メタデータと計画（読み取り専用）

すべてのメタデータスナップショットは切り離され、決定的にソートされます。計画はファイルを書きません。

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();

const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);
console.log(plan.blockers);
```

## プロジェクトファイルの書き込み

```ts
if (plan.blockers.length === 0) {
  const result = await zealakit.scaffold.create(
    { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
    { cwd: "/tmp/work" },
  );
  console.log(result.outputDirectory);
}
```

`scaffold.create` は staging → validate → atomic commit を実行し、書き込む前に無効な設定または空でない宛先を拒否します。

## 複数アプリの stack（`monorepo` と `polyrepo`）

Next.js と Go を組み合わせる場合は `polyrepo` を使用します。`monorepo` は Node.js テンプレートのみ対応しています。

```ts
const stack = {
  projectName: "shop",
  mode: "polyrepo" as const,
  members: [
    { name: "web", templateId: "next", recipeIds: ["oxc"] },
    { name: "api", templateId: "gin-api", recipeIds: [] },
  ],
};
const options = { cwd: "/tmp/work" };
const stackPlan = zealakit.scaffold.planStack(stack, options);
if (stackPlan.blockers.length === 0) {
  const stackResult = await zealakit.scaffold.createStack(stack, options);
  console.log(stackResult.members.map((m) => m.outputDirectory));
}
```

## 既存プロジェクト

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` は、オフラインの構造、skill、manifest、依存関係、`.env` 確認を実行し、`ProjectCheckReport`（`schemaVersion: 1`、`ok`、`summary`、`diagnostics`、`appliedFixes?`）を返します。

## エラーと安定性

| エラー                                         | 発生元                                    |
| ---------------------------------------------- | ----------------------------------------- |
| `ScaffoldValidationError`（`errors[]`）        | 無効な設定、空でない宛先、計画/出力の検証 |
| `ScaffoldCommitError`（バックアップ/一時パス） | ファイルシステムまたは commit の失敗      |

`zealakit/api` は終了コードではなく例外を使います。ランタイムの export は `tests/unit/api-public-exports.test.ts` で固定され、`pnpm test:pack` でスモークテストされます。[安定性契約](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) を参照してください。
