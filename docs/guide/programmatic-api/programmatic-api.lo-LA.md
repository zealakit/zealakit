# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

ໃຊ້ Zealakit ໂດຍກົງຈາກ TypeScript (Node.js 22.12+, ບໍ່ຕ້ອງການ TTY/`@clack/prompts`/`process.exit`). package npm `zealakit` ສົ່ງ ESM API ພ້ອມ type ມາໃນຕົວຢູ່ **`zealakit/api`**, ຫຸ້ມ registry, metadata, scaffold ແລະ ຂັ້ນຕອນກວດຄວາມສອດຄ່ອງດຽວກັນກັບ CLI.

ພາຍໃນ repo ນີ້, API re-export `@zealakit/core` ພ້ອມທັງ 5 ໂມດູນ ecosystem (`node`, `go`, `python`, `rust`, `godot`).

## ລົງທະບຽນ Ecosystem

ການລົງທະບຽນແມ່ນແບບຊັດເຈນ — `createZealakit` ບໍ່ເຄີຍ import ecosystem ແບບ dynamic. ແຕ່ລະການເອີ້ນສ້າງ `Registry` ທີ່ແຍກກັນ (`AsyncLocalStorage`) ເພື່ອໃຫ້ instance ແຍກກັນບໍ່ຮົ່ວສະຖານະ.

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

id ຂອງ ecosystem ທີ່ຊ້ຳ ຫຼື ບໍ່ຮູ້ຈັກຈະ throw ກ່ອນມີຜົນຂ້າງຄຽງໃດໆ.

## Metadata ແລະ ການວາງແຜນ (ອ່ານຢ່າງດຽວ)

snapshot ຂອງ metadata ທຸກອັນຖືກແຍກ ແລະ ຈັດລຽງແບບກຳນົດໄດ້. ການວາງແຜນບໍ່ເຄີຍຂຽນໄຟລ໌.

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

## ຂຽນໄຟລ໌ໂຄງການ

```ts
if (plan.blockers.length === 0) {
  const result = await zealakit.scaffold.create(
    { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
    { cwd: "/tmp/work" },
  );
  console.log(result.outputDirectory);
}
```

`scaffold.create` ແລ່ນ staging → validate → atomic commit ແລະ ປະຕິເສດ config ທີ່ບໍ່ຖືກຕ້ອງ ຫຼື ປາຍທາງທີ່ບໍ່ວ່າງກ່ອນຂຽນ.

## Stack ຫຼາຍແອັບ (`monorepo` ແລະ `polyrepo`)

ໃຊ້ `polyrepo` ເມື່ອລວມ Next.js ແລະ Go. `monorepo` ຮອງຮັບສະເພາະ template Node.js.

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

## ໂຄງການທີ່ມີຢູ່

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` ແລ່ນການກວດໂຄງສ້າງ, skill, manifest, dependency ແລະ `.env` ແບບ offline ແລະ ຄືນ `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## ຂໍ້ຜິດພາດ ແລະ ຄວາມສະຖຽນ

| ຂໍ້ຜິດພາດ                                   | ເກີດຈາກ                                     |
| ---------------------------------------- | ------------------------------------------ |
| `ScaffoldValidationError` (`errors[]`)   | config ບໍ່ຖືກຕ້ອງ, ເປົ້າໝາຍບໍ່ວ່າງ, ການກວດແຜນ/ຜົນອອກ |
| `ScaffoldCommitError` (path ສຳຮອງ/ຊົ່ວຄາວ) | ລະບົບໄຟລ໌ ຫຼື commit ລົ້ມເຫຼວ                     |

`zealakit/api` ໃຊ້ exception ແທນລະຫັດອອກ. export ຕອນແລ່ນຖືກລັອກໂດຍ `tests/unit/api-public-exports.test.ts` ແລະ ທົດສອບແບບ smoke ໂດຍ `pnpm test:pack` — ເບິ່ງ [ສັນຍາຄວາມສະຖຽນ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md).
