# ປະກອບສ່ວນກັບ Zealakit

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [ແກ້ບັນຫາ](../troubleshoot/troubleshoot.lo-LA.md)

ໜ້ານີ້ແທນ `README_DEV.md` ທີ່ເຄີຍຢູ່ root. ເອກະສານຜູ້ໃຊ້ເລີ່ມຈາກ [README](https://github.com/zealakit/zealakit/blob/main/README.md) ແລະ [ຄູ່ມືຜູ້ໃຊ້](../README.md).

## ໂຄງສ້າງ repository

pnpm monorepo ນີ້ກຽມ 6 ເປົ້າໝາຍເຜີຍແຜ່: `zealakit` ທີ່ root ພ້ອມ `@zealakit/zlk-sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia` ແລະ `@zealakit/zlk-pack-3d`. `internal/*` ແລະ `packages/cli` ຍັງເປັນ private.

| ພື້ນທີ່ | Path |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Pack | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Core ແລະ API | `internal/core/`, `internal/api/`, `internal/mcp/` |
| template ແລະ recipe | `templates/`, `recipes/` |
| Schema | `schema/` |
| ເອກະສານຜູ້ໃຊ້ | `docs/guide/`, `docs/overview/`, `docs/brd/`, `docs/spec/` |

## ຜູ້ເປັນເຈົ້າຂອງ metadata

| ຂໍ້ມູນ                                   | ຜູ້ເປັນເຈົ້າຂອງ                           |
| ------------------------------------- | ------------------------------------ |
| Scope, ໝວດ, UI framework, ecosystem   | `internal/core/src/constants/`       |
| registry ຂອງ template ແລະ recipe      | `packages/pack-coding/ecosystems/`   |
| ຄຳຖາມ `info --json`                   | `internal/core/src/info/`            |
| ການກວດຄວາມສອດຄ່ອງ                      | `internal/core/src/project/check.ts` |
| flag ຂອງ CLI ແລະ metadata ຂອງ package | `packages/cli/src/`                  |

`zealakit info --json` ອ່ານ registry ທີ່ແລ່ນຢູ່. filter ທີ່ບໍ່ຖືກຕ້ອງອອກ `2`. checkout ນີ້ລາຍງານ schema version `5`, 31 template ແລະ 96 recipe.

## ເອກະສານ ແລະ ການຫຸ້ມຫໍ່

ໜ້າພາບລວມສາທາລະນະຢູ່ໃຕ້ `docs/overview/`. `pnpm docs:check` ກວດ unit ພາບລວມນັ້ນ ແລະ ການແປຂອງມັນ. tarball ຂອງ root ສົ່ງ `dist/`, `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/`, `schema/` ແລະ `skills/`. ມັນບໍ່ສົ່ງບັນທຶກຂອງ maintainer.

skill ທີ່ໃຊ້ຮ່ວມຢູ່ໃນ `recipes/_shared/`. ແລ່ນ `pnpm sync:skills` ຫຼັງແກ້ພວກມັນ. `pnpm check:skills` ກວດຄວາມກົງກັນ.

ຂໍ້ກຳນົດ beta.13 ຢູ່ໃນ [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md). ສັນຍາຢູ່ໃນ [ຂໍ້ກຳນົດທາງເທັກນິກ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md).

## Editor ແລະ ການກວດ

ໃຊ້ Oxlint ແລະ Oxfmt. ການກວດທີ່ຮູ້ປະເພດແລ່ນຜ່ານ `pnpm typecheck`.

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

ຂັ້ນຕອນ release ຢູ່ໃນ [ຄູ່ມື release](../release/release.lo-LA.md). ການເຜີຍແຜ່ຕ້ອງການການອະນຸຍາດແຍກ. ໜ້ານີ້ບໍ່ອະນຸຍາດສິ່ງນັ້ນ.
