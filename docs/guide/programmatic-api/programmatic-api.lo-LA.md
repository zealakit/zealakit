# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Zealakit ສາມາດນຳໃຊ້ຈາກ TypeScript ໄດ້ໂດຍບໍ່ຕ້ອງເອີ້ນໃຊ້ CLI. API ນີ້ເປັນ façade ບາງໆທີ່ຄອບທັບ registry, ຊັ້ນຄົ້ນຫາ metadata, ຂະບວນການ scaffold ແລະ ຕົວກວດສອບຄວາມສອດຄ່ອງຂອງໂຄງສ້າງອັນດຽວກັນກັບທີ່ CLI ໃຊ້.

**ການແຈກຢາຍ:** ແພັກເກັດ npm `zealakit` ສົ່ງ API ມາໃນຮູບແບບ subpath `zealakit/api` (ESM, ພ້ອມ types ໃນຕົວ) ຄຽງຄູ່ກັບ CLI. ພາຍໃນ repo ນີ້ ໂຄດດຽວກັນແມ່ນ `@zealakit/core` ບວກກັບ `@zealakit/ecosystem-node` / `@zealakit/ecosystem-go` / `@zealakit/ecosystem-python`.

```ts
import { createZealakit, goEcosystem, nodeEcosystem, pythonEcosystem } from "zealakit/api";
```

## Requirements

- Node.js 22.12+
- ບໍ່ມີການນຳໃຊ້ terminal, TTY, `@clack/prompts` ຫຼື `process.exit`.

## Register ecosystems

ການລົງທະບຽນແມ່ນຊັດເຈນ ແລະ ປອດໄພ; `createZealakit` ບໍ່ເຄີຍ import ແພັກເກັດ ecosystem ແບບໄດນາມິກ. ໃຊ້ສະເພາະ ecosystem ທີ່ທ່ານຕ້ອງການ.

```ts
import { createZealakit, nodeEcosystem } from "zealakit/api";

const zealakit = createZealakit({ ecosystems: [nodeEcosystem] });
```

ທັງສາມ ecosystem:

```ts
const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
});
```

- ecosystem id ທີ່ຊ້ຳກັນ ຫຼື ບໍ່ຮູ້ຈັກຈະໂຍນ error ກ່ອນທີ່ຈະມີຜົນຂ້າງຄຽງການລົງທະບຽນໃດໆ.
- ການເອີ້ນໃຊ້ `createZealakit()` ແຕ່ລະຄັ້ງຈະສ້າງ instance ຂອງ `Registry` ທີ່ແຍກອອກຈາກກັນ (ຈຳກັດຂອບເຂດຜ່ານ `AsyncLocalStorage`) ເພື່ອໃຫ້ຫຼາຍ instance ທີ່ມີ ecosystem ຕ່າງກັນບໍ່ຮົ່ວໄຫຼສະຖານະຂ້າມກັນ.

## Metadata

ຜົນໄດ້ຮັບທັງໝົດແມ່ນ snapshot ທີ່ແຍກຕົວອອກມາພ້ອມການຈັດລຳດັບທີ່ແນ່ນອນ.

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

ການວາງແຜນບໍ່ເຄີຍຂຽນໄຟລ໌ ຫຼື ສ້າງໂຟນເດີ.

## Scaffold execution (explicit)

```ts
const result = await zealakit.scaffold.create(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);

console.log(result.outputDirectory); // absolute target directory
```

- ແລ່ນຂະບວນການ staging → validate → atomic commit ແບບດຽວກັບ CLI, ລວມທັງການລວມ manifest, `.cursor → .agents`, ແລະ ການກວດສອບຜົນໄດ້ຮັບທີ່ສ້າງຂຶ້ນ.
- ປະຕິເສດການຕັ້ງຄ່າທີ່ບໍ່ຖືກຕ້ອງ ແລະ ໂຟນເດີປາຍທາງທີ່ບໍ່ວ່າງ (ຄວາມໝາຍ `yes` ແບບບໍ່ໂຕ້ຕອບ) ກ່ອນຂຽນ.
- `recipeIds` ໃນຜົນໄດ້ຮັບກົງກັບຊຸດ recipe ທີ່ແກ້ໄຂແລ້ວຕາມແຜນ.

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

| Error | ເກີດຂຶ້ນໂດຍ |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | ການຕັ້ງຄ່າບໍ່ຖືກຕ້ອງ, ປາຍທາງບໍ່ວ່າງ, ການກວດສອບແຜນ/ຜົນໄດ້ຮັບ |
| `ScaffoldCommitError` (ເສັ້ນທາງສຳຮອງ/ຊົ່ວຄາວໃນ error) | ຄວາມລົ້ມເຫຼວຂອງລະບົບໄຟລ໌/commit |

Programmatic API ບໍ່ໄດ້ໃຊ້ exit codes.

## Existing projects

```ts
const plan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (plan.blockers.length === 0) zealakit.project.applyAdd(plan); // conflicts are kept
const checkReport = zealakit.project.check("./my-app", { strict: false, fix: false }); // ProjectCheckReport
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check(dir, options)` ແລ່ນການກວດສອບຄວາມສອດຄ່ອງແບບອອບໄລນ໌ດ້ານໂຄງສ້າງ, ເອກະສານ/skill ຂອງ agent, manifest/dependency, ແລະ `.env`, ແລ້ວສົ່ງຄືນ `ProjectCheckReport` ທີ່ມີໂຄງສ້າງ (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Stability

`zealakit/api` ປະຕິບັດຕາມ [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md): ລາຍການ export ຕອນ runtime ຖືກລັອກໄວ້ໂດຍ `tests/unit/api-public-exports.test.ts`, ແລະ tarball ທີ່ແພັກແລ້ວຈະຖືກຕິດຕັ້ງ, ແລ່ນ ແລະ ກວດສອບ type ໂດຍ `pnpm test:pack`.
