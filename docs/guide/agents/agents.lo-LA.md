# ເຮັດວຽກກັບ AI agent

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [ການຕິດຕາມ feature](../feature/feature.lo-LA.md)

ຕິດຕັ້ງ CLI ກ່ອນ, ຕາມທີ່ອະທິບາຍໃນ [ເລີ່ມຕົ້ນ](../../overview/overview.lo-LA.md#install). ໃຫ້ agent path ຂອງໂຄງການ, feature id ແລະ ຄຳສັ່ງຕໍ່ໄປ. ວາງທັງ repository ສະເພາະເມື່ອການສົ່ງຕໍ່ສັ້ນຍັງບໍ່ພຽງພໍ. ຂໍ packet workflow ເຕັມສະເພາະເມື່ອ summary ຖືກ blocked ຫຼື ຕົກການອ້າງອີງທີ່ທ່ານຕ້ອງການ.

## ໃຊ້ເປັນ plugin AI

Claude, Codex, DSH, Antigravity ແລະ Grok ໃຊ້ plugin:

```bash
zealakit plugin install claude
zealakit plugin install
```

ສຳລັບ agent ທີ່ບໍ່ຢູ່ໃນລາຍການນັ້ນ, ຕິດຕັ້ງ skill ໃນໂຟນເດີໂຄງການ:

```bash
zealakit skill install
```

ຫຼັງ `zealakit plugin install`, Claude, Codex, DSH, Antigravity ແລະ Grok ສາມາດແລ່ນຄຳສັ່ງ stage `/zlk-*`. ເພີ່ມຄຳຂໍໃນແຖວດຽວກັນ. ທ່ານເລີ່ມດ້ວຍ:

```text
/zlk-analyze Write the product facts for a todo app
```

| ຄຳສັ່ງ | agent ເຮັດຫຍັງ |
| --- | --- |
| `/zlk-analyze` | ຂຽນການຄົ້ນພົບ ແລະ ການວິເຄາະທຸລະກິດໄວ້ໃຕ້ `docs/product/` |
| `/zlk-plan` | ຂຽນແຜນແບບແບ່ງໄລຍະ ແລະ ຢຸດເພື່ອລໍການອະນຸມັດຂອງທ່ານ |
| `/zlk-uxui` | ຂຽນ spec UX/UI ແບບຂໍ້ຄວາມ. ຕ້ອງການ `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | ເບິ່ງການປ່ຽນ code ລ່ວງໜ້າ, ລໍການອະນຸມັດ, ແລ້ວຂຽນ ແລະ ກວດ. agent ຖາມກ່ອນໃຊ້ `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | ກຽມ spec ຮູບພາບ ແລະ ແຜນ asset. ຕ້ອງການ `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | ກຽມ storyboard ວິດີໂອ. ຕ້ອງການ `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | ກຽມ cue sheet ສຽງ. ຕ້ອງການ `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | ສ້າງ model 3D ຈາກການວິເຄາະ ແລະ ແຜນທີ່ອະນຸມັດແລ້ວ. ໃຊ້ plugin, skill ຫຼື ເຄື່ອງມື 3D ທີ່ມີຢູ່ແລ້ວເມື່ອມີ. ແນະນຳ Sculta ສະເພາະເມື່ອບໍ່ມີອັນໃດ |
| `/zlk-review` | ຂຽນລາຍງານການທົບທວນ |
| `/zlk-workflow` | ແລ່ນ stage ທີ່ເລືອກຈາກການວິເຄາະຮ່ວມອັນດຽວ |

> ໝາຍເຫດສຳລັບ Claude ແລະ Codex: Claude ໃຊ້ `/zealakit:analyze` ແລະ ຍັງເກັບຊື່ເກົ່າ `/zealakit:zlk-analyze`. Codex ໃຊ້ `$zlk-analyze` ແລະ `$analyze`. ຖ້າ Codex ໃຊ້ຊື່ plugin, ໃຫ້ພິມ `$zealakit:zlk-analyze` ຫຼື `$zealakit:analyze`. ຖ້າຄຳສັ່ງຂາດ, ເປີດ session agent ໃໝ່.

ທ່ານຍັງເປັນຜູ້ຕັດສິນຜະລິດຕະພັນ, ອະນຸມັດແຜນ, ແລະ ທົບທວນຮູບພາບ ຫຼື ວິດີໂອໃດໆ.

## summary ສັ້ນ

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

JSON summary ທີ່ກວດແລ້ວສຳລັບ Contact Desk ຢູ່ຕ່ຳກວ່າງົບ 4096 ໄບຕ໌, ລວມ newline ທ້າຍ. ການຈັດຕັ້ງຈຳກັດ summary ທີ່ serialize ໄວ້ທີ່ 4096 ໄບຕ໌ UTF-8. ເມື່ອຟີລດໜຶ່ງບໍ່ພໍ, summary ເພີ່ມ `omittedCount` ແລະ ຕັດການອ້າງອີງ, path ຂອງ evidence ຫຼື diagnostic. ມັນເກັບ status ແລະ ການກະທຳຕໍ່ໄປເມື່ອສ່ວນເຫຼົ່ານັ້ນຍັງພໍ.

`workflow --feature F-EXPORT --json` ໂດຍບໍ່ມີ `--summary` ອອກ `2` ແລະ ຂໍທັງສອງ flag.

ຮູບແບບປະກອບ, ບໍ່ແມ່ນ packet ເຕັມ:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` ສາມາດເປັນ `pending`, `stale`, `verified`, `ready` ຫຼື `blocked`. `blocked` ໝາຍວ່າ workflow ຢຸດແລ້ວ, ລວມທັງເມື່ອ pack ທີ່ຈຳເປັນຍັງຂາດ. artifact ທີ່ stale ແມ່ນບັນຫາທີ່ຕ້ອງທົບທວນ, ບໍ່ແມ່ນຫຼັກຖານວ່າ summary ເອງແລ່ນບໍ່ໄດ້.

## prompt ທີ່ໃຊ້ຄືນໄດ້

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## ຂອບເຂດຂອງ recipe

`recipe resolve fetch-client` ສາມາດເລືອກ `axios` ສຳລັບ template client ທີ່ເຂົ້າກັນໄດ້. `recipe resolve relational-storage` ສາມາດເລືອກ `drizzle-orm` ສຳລັບ template server ຫຼື hybrid ທີ່ເຂົ້າກັນໄດ້, ແລະ ຍັງລາຍງານວຽກ database ດ້ວຍມື. ບໍ່ມີຜົນໃດໝາຍວ່າທຸກ template ຮອງຮັບ recipe ນັ້ນ. ເບິ່ງລ່ວງໜ້າດ້ວຍ `add <recipe> --dry-run` ແລະ ອ່ານເຫດຜົນທີ່ຖືກປະຕິເສດກ່ອນນຳສິ່ງໃດໄປໃຊ້.

ຕໍ່ໄປ: [ກວດ deliverable](../deliverables/deliverables.lo-LA.md).
