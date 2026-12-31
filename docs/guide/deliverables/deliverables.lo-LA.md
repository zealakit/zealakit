# ກວດ deliverable

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [ການສົ່ງຕໍ່ໃຫ້ agent](../agents/agents.lo-LA.md)

ໄຟລ໌ທີ່ຖືກສ້າງບໍ່ແມ່ນ evidence ທີ່ທົບທວນແລ້ວ. ການກວດຂຽນ `docs/product/evidence/<id>.json`. ການຍອມຮັບຂຽນ `docs/product/evidence/<id>.accepted.json` ແລະ ອັບເດດ digest ໃນ `docs/product/artifacts.json`.

## ເລີ່ມຕົ້ນ ແລະ ກວດ

ໂຄງການຕ້ອງການ `docs/product/context.json` ແລະ feature id ຈາກໄຟລ໌ນັ້ນ.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run ພິມ inventory ແລະ ບໍ່ຂຽນຫຍັງ. ຮູບແບບທີ່ຂຽນສ້າງ `docs/product/artifacts.json` ເມື່ອໄຟລ໌ຍັງຂາດ. ຖ້າ inventory ມີຢູ່ແລ້ວ ແລະ ບໍ່ຄຸ້ມ feature, ການເລີ່ມຕົ້ນອອກ `3` ດ້ວຍ `Artifact inventory does not include feature <id>.` ແລະ ບໍ່ຂຽນຫຍັງ.

`--check-artifacts` ຂຽນ evidence ທາງເທັກນິກປັດຈຸບັນ. ຜົນອອກທີ່ຍັງຂາດຄົງເປັນ `pending`. ຄຳສັ່ງອອກ `3` ໃນຂະນະທີ່ຍັງມີການກວດທີ່ບໍ່ແມ່ນ `pass`.

## ຍອມຮັບ, ຜົນ stale, ແລະ ການທົບທວນສ້າງສັນ

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

ບັນທຶກສະເພາະຫຼັງຈາກການກວດທີ່ກົງກັນຜ່ານສຳລັບໄບຕ໌ປັດຈຸບັນ. ການບັນທຶກ `app` ກ່ອນມີການກວດທີ່ຜ່ານອອກ `3` ດ້ວຍ `Current evidence is missing, stale or incomplete.`

artifact ທີ່ຍອມຮັບແລ້ວກາຍເປັນ `stale` ເມື່ອ input ຂອງມັນປ່ຽນ, ລວມ `kind`, `path`, input ຂອງ feature, ຫຼື digest ຂອງ upstream. ມັນກາຍເປັນ `review-required` ເມື່ອໄບຕ໌ຂອງຜົນອອກປ່ຽນ. ແລ່ນການກວດຄືນ, ເບິ່ງຜົນອອກໃໝ່, ແລ້ວບັນທຶກອີກ.

artifact ຂອງຮູບພາບ, ວິດີໂອ ແລະ scene ຕ້ອງການການຕັດສິນຂອງມະນຸດ:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

ຢ່າໃຫ້ agent ເພີ່ມ `--approve-creative`. ທົບທວນຮູບ ຫຼື ການບັນທຶກກ່ອນ. status ຂອງ CLI ແມ່ນ `pending`, `stale`, `review-required` ແລະ `verified`. ບໍ່ມີ status pending-review ແຍກ.

## ຂາດຮູບພາບ, ວິດີໂອ, ຫຼື CSV

| ຜົນອອກທີ່ຂາດ | ສິ່ງທີ່ຕ້ອງເຮັດ |
| --- | --- |
| `dist/index.html` | build ແອັບ, ແລ້ວກວດ `app` ອີກ |
| ຄູ່ມື ຫຼື ໜ້າ launch | ຂຽນປ້າຍ feature ທີ່ເຜີຍແຜ່ແລ້ວລົງໃນໄຟລ໌ນັ້ນ, ແລ້ວກວດອີກ |
| `docs/launch/export.png` | ຖ່າຍ UI ຈິງ ແລະ ບັນທຶກ PNG ນັ້ນ, ແລ້ວກວດ `screenshot` |
| `docs/launch/export.webm` | ບັນທຶກຄລິບການສົ່ງອອກຍາວ 5–30 ວິນາທີ, ແລ້ວກວດ `demo` |
| CSV | ແລ່ນການສົ່ງອອກຂອງແອັບ ແລະ ປຽບໄຟລ໌ທີ່ດາວໂຫຼດກັບລາຍຊື່ຜູ້ຕິດຕໍ່ທີ່ຄາດໄວ້, ລວມຊື່ທີ່ມີເຄື່ອງໝາຍສຽງ ແລະ ເຄື່ອງໝາຍຈຸດໃນຊື່ບໍລິສັດ |

ການກວດທີ່ pending ແມ່ນການກະທຳຕໍ່ໄປ. ມັນບໍ່ແມ່ນການທົບທວນທີ່ຜ່ານ.

ຕໍ່ໄປ: [ແກ້ບັນຫາ](../troubleshoot/troubleshoot.lo-LA.md).
