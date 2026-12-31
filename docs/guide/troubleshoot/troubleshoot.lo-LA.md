# ແກ້ບັນຫາ ແລະ ປະກອບສ່ວນ

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [deliverable](../deliverables/deliverables.lo-LA.md)

| ອາການ | ສາເຫດທີ່ເປັນໄປໄດ້ | ຄຳສັ່ງຕໍ່ໄປ |
| --- | --- | --- |
| `satellite_missing` ແລະ exit `3` | pack ຍັງບໍ່ໄດ້ຕິດຕັ້ງຄຽງ CLI ຫຼື ໃນຄັງເຄື່ອງມືຂອງຜູ້ໃຊ້ | ອ່ານ diagnostic, ແລ້ວແລ່ນ `zealakit setup` ແລະ ເກັບ pack ນັ້ນ. package ຂອງ pack beta.13 ຍັງບໍ່ໄດ້ເຜີຍແຜ່ໃນ npm |
| `Choose a project root with a valid zealakit.json.` | ຄຳສັ່ງແລ່ນນອກໂຄງການທີ່ສ້າງແລ້ວ | `cd` ເຂົ້າໂຄງການ, ຫຼື ສົ່ງ `--cwd` ໃນຄຳສັ່ງທີ່ຮັບ flag ນັ້ນ |
| `Provide a readable docs/product/context.json` | ຄຳສັ່ງ feature ແລ່ນກ່ອນມີ product context | ສຳເນົາ ຫຼື ຂຽນ `docs/product/context.json`, ແລ້ວລອງໃໝ່ |
| `No artifacts match that feature ID.` | id ບໍ່ມີໃນ inventory ຫຼື context | ອ່ານ `features` ໃນ `docs/product/context.json` ແລະ ໃຊ້ id ນັ້ນ |
| status ຂອງ artifact ເປັນ `stale` | input, `kind`, `path`, ຫຼື artifact ຂອງ upstream ປ່ຽນ | `review --check-artifacts --feature F-EXPORT`, ເບິ່ງ, ແລ້ວບັນທຶກອີກ |
| `create` ລາຍງານ `unknown option '--cwd'` | `create` ໃຊ້ໂຟນເດີປັດຈຸບັນ | `cd` ໄປຫາໂຟນເດີເຮັດວຽກກ່ອນ |
| CLI ທີ່ເຜີຍແຜ່ແລ້ວບໍ່ມີ `recipe resolve` ຫຼື `plugin install` | npm `latest` ຍັງເປັນ `1.0.0-beta.12` | ກວດ `zealakit --version`. ຄຳສັ່ງເຫຼົ່ານີ້ຕ້ອງການ `1.0.0-beta.13` |

ການຕັ້ງຄ່າສຳລັບຜູ້ປະກອບສ່ວນ, ໂຄງສ້າງ repository, ແລະ ການກວດຂອງ maintainer ຍ້າຍໄປຢູ່ [ປະກອບສ່ວນ](../contributing/contributing.lo-LA.md).
