# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit ຍັງຢູ່ໃນໄລຍະ beta: ຍັງບໍ່ມີຫຍັງເປັນຂັ້ນສຸດທ້າຍ, ແລະ ຍັງບໍ່ມີການວາງແຜນປ່ອຍລຸ້ນສະຖຽນໃນຮອບນີ້. ໜ້ານີ້ສະແດງລາຍການສິ່ງທີ່ລຸ້ນສະຖຽນໃນອະນາຄົດຕັ້ງໃຈຈະຮັກສາໄວ້, ແລະ ການທົດສອບທີ່ຕຶງແຕ່ລະລາຍການໄວ້ **ໃນມື້ນີ້**. ຈົນກວ່າຈະເຖິງຕອນນັ້ນ ສັນຍາອາດຈະມີການປ່ຽນແປງ — ແຕ່ຕ້ອງເປັນໄປຢ່າງຕັ້ງໃຈເທົ່ານັ້ນ: ການປ່ຽນແປງທີ່ເຮັດໃຫ້ການທົດສອບສັນຍາບໍ່ຜ່ານ ຕ້ອງມີລາຍການ **Breaking** ໃນ `CHANGELOG.md` ພາຍໃນ pull request ດຽວກັນ.

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| ຄຳສັ່ງ ແລະ flags ຂອງ CLI (`create`, `check`, `add`, `info`, `doctor`, `outdated`, `recipe`, `skill`, `mcp`) | `tests/unit/contract-cli.test.ts` ປຽບທຽບແຕ່ລະ `--help` ກັບ `tests/fixtures/help/*.txt` | `UPDATE_SNAPSHOTS=1 pnpm test:unit` ແລະ ກວດສອບ diff |
| ລະຫັດອອກ `0` ປົກກະຕິ · `1` ພາຍໃນ · `2` ການນຳໃຊ້ · `3` ການຢືນຢັນ/ກວດສອບບໍ່ຜ່ານ | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`, `schemaVersion` 1 | `schema/zealakit.schema.json`, `tests/unit/project-manifest.test.ts`, fixtures `tests/fixtures/projects/*-beta4` ແລະ `*-beta6` | ຟິວໃໝ່ເປັນການເພີ່ມເຕີມ; ຮູບແບບທີ່ຕ່າງອອກໄປຕ້ອງການ `schemaVersion` 2 |
| `info --json` (`schemaVersion: 5`), `create --json`, `create --dry-run --json`, `check --json`, `add --json`, `doctor --json`, `outdated --json` | `schema/*.schema.json`, `tests/unit/contract-schemas.test.ts` | ຟິວເພີ່ມເຕີມສາມາດໃຊ້ໄດ້; ການລຶບ/ປ່ຽນຊື່ຟິວບັງຄັບຖືເປັນ breaking |
| Programmatic API: `@zealakit/core` ແລະ `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` ລັອກ runtime exports | `./internal` **ບໍ່ມີ** ຄຳໝັ້ນສັນຍາດ້ານຄວາມສະຖຽນ |
| `zealakit.json` ສຳລັບ stacks, `schemaVersion` 2 (`schema/zealakit-stack.schema.json`); `recipe.json` (`schema/recipe.schema.json`); `create --stack --json` (`schema/stack-result.schema.json`) | `tests/unit/stack.test.ts`, `tests/unit/external-recipes.test.ts` | project manifests v1 ຍັງອ່ານໄດ້; v2 ປະກົດຢູ່ສະເພາະ root ຂອງ stack |
| ຊື່ເຄື່ອງມື MCP ແລະ ການຈັບມືໂປຣໂຕຄໍ (`zealakit mcp` — 10 ເຄື່ອງມື ລວມທັງ `plan_stack`, `create_stack`, `check`) | `tests/unit/mcp.test.ts`, `tests/unit/agent-workflow.test.ts` | ເຄື່ອງມືໃໝ່ເປັນການເພີ່ມເຕີມ; ການປ່ຽນຊື່/ລຶບອັນໜຶ່ງຖືເປັນ breaking |
| ປະເພດ ແລະ runtime ຂອງ `zealakit/api` ໃນ tarball ທີ່ແພັກແລ້ວ | `pnpm test:pack` (ລັນ ແລະ ກວດສອບປະເພດ) | — |
| Ecosystem ids (`node`, `go`, `python`) ໃນ `zealakit.json`, `info --ecosystem`, ແລະ schemas | `schema/*.json`, `tests/unit/ecosystem-parity.test.ts`, `tests/unit/python-ecosystem.test.ts` | ecosystems ໃໝ່ເປັນການເພີ່ມເຕີມ |
| ເສັ້ນທາງການອັບເກຣດ: ໂປຣເຈັກທີ່ສ້າງໂດຍ beta ກ່ອນໜ້າຍັງໃຊ້ງານໄດ້ກັບ `check`, `add`, `doctor`, `outdated` | `tests/unit/contract-fixtures.test.ts` | ສ້າງ fixtures ຄືນໃໝ່ສະເພາະເພື່ອເພີ່ມ beta ໃໝ່, ຫ້າມໃຊ້ເພື່ອປິດບັງການແຕກຫັກ |

schemas ຈະກວດສອບ _envelope_ ຂອງແຕ່ລະຜົນລັບ (keys ທີ່ບັງຄັບ, enums, ປະເພດ). ຟິວພາຍໃນ `info` metadata payloads ສາມາດເພີ່ມຂຶ້ນໄດ້.

## Rules

1. **ການເພີ່ມເຕີມແມ່ນອິດສະຫຼະ.** ຄຳສັ່ງ, flags, ຟິວ JSON ທາງເລືອກ, recipes ແລະ templates ໃໝ່ບໍ່ຈຳເປັນຕ້ອງປ່ຽນສັນຍາ.
2. **ການປ່ຽນແປງທີ່ແຕກຫັກຕ້ອງມີບັນທຶກ.** ການລຶບ ຫຼື ປ່ຽນຊື່ຄຳສັ່ງ, flag, ຟິວ JSON ບັງຄັບ, ລະຫັດອອກ ຫຼື ຟິວ `zealakit.json` ຕ້ອງມີລາຍການ "Breaking" ໃນ `CHANGELOG.md` ແລະ ອັບເດດ snapshots/schemas ໃນການປ່ຽນແປງດຽວກັນ.
3. **ປະກາດເລີກໃຊ້ກ່ອນລຶບ.** ຄຳສັ່ງ ຫຼື flag ທີ່ເລີກໃຊ້ຈະພິມຄຳເຕືອນ ແລະ ຖືກບັນທຶກເປັນ deprecated ຢ່າງໜ້ອຍໜຶ່ງ beta ກ່ອນທີ່ຈະຖືກລຶບ.
4. **ໂປຣເຈັກທີ່ຖືກສ້າງຂຶ້ນບໍ່ໄດ້ຢູ່ໃນຂອບເຂດ.** _ເນື້ອໃນ_ ຂອງ template ແລະ recipe ມີການປ່ຽນແປງລະຫວ່າງລຸ້ນ; ໃຊ້ `zealakit outdated` / `zealakit add` ເພື່ອເບິ່ງ ແລະ ນຳໃຊ້ຄວາມແຕກຕ່າງ.

## Removed

- **ລະບົບຍ່ອຍ Project Discovery (`1.0.0-beta.6`):** ໄດ້ລຶບ `zealakit discovery`, `create --discover`, `info --discover`, MCP `recommend`, `zealakit.discovery`, `schema/discovery-response.schema.json`, ຟິວ `INFO_SCHEMA_VERSION` 4 (`projectTypes`, `capabilities`, `discovery`), ແລະ `ZealakitApiError`.
- `zealakit [name] -t … -w …` (ຮູບແບບ root scaffold) — ຖືກລຶບແລ້ວ; ມັນອອກດ້ວຍລະຫັດ `2` ພ້ອມຕົວຊີ້ໄປຫາ `zealakit create`. `zealakit --info` ຍັງຄົງເປັນ alias ຂອງ `zealakit info`.

## Currently deprecated

ບໍ່ມີ.

## Experimental

ຕອນນີ້ຍັງບໍ່ມີຫຍັງຖືກໝາຍວ່າເປັນ experimental.
