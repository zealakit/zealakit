# ຕິດຕາມ feature ໜຶ່ງ

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [ເລີ່ມຕົ້ນ](../../overview/overview.lo-LA.md#install)

ການເດີນຜ່ານນີ້ໃຊ້ fixture Contact Desk ໃນ `tests/fixtures/product-factory/contact-desk`. id ຂອງ feature ທີ່ເຜີຍແຜ່ແລ້ວແມ່ນ `F-EXPORT`. ປ້າຍຂອງມັນແມ່ນ `Export contacts to CSV`. `F-SYNC` ຍັງຢູ່ໃນສະຖານະສະເໜີ ແລະ ບໍ່ຢູ່ໃນຂໍ້ຄວາມ launch.

fixture ໃຫ້ brief, `context.json`, CSV ທີ່ຄາດໄວ້, quickstart ແລະ ໜ້າ launch. ມັນບໍ່ແທນແອັບທີ່ທ່ານຍັງຕ້ອງສ້າງ. scaffold `vite-react` ໃໝ່ບໍ່ມີປຸ່ມສົ່ງອອກ ຫຼື `contacts.csv`.

ເກັບຕົວຢ່າງນີ້ໃນໂຟນເດີທີ່ໃຊ້ແລ້ວຖິ້ມໄດ້. ຢ່າຊີ້ຄຳສັ່ງໄປຫາ checkout demo ສ່ວນຕົວ.

## ກຽມຕົວຢ່າງ

ຕິດຕັ້ງ CLI ຕາມທີ່ອະທິບາຍໃນ [ເລີ່ມຕົ້ນ](../../overview/overview.lo-LA.md#install). fixture Contact Desk ຢູ່ໃນ repository ຂອງ Zealakit. ແທນ `/path/to/zealakit` ດ້ວຍ path ຂອງ repository ນັ້ນ. ຈາກນັ້ນ:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` ແມ່ນບັນທຶກ feature. ອ່ານ `features` ແລະ ໃຊ້ id ທີ່ມີຢູ່ໃນນັ້ນ. id ທີ່ເຜີຍແຜ່ແລ້ວຂອງ fixture ນີ້ແມ່ນ `F-EXPORT`. ຢ່າສ້າງ id ຂຶ້ນເອງ.

ທ່ານຍັງຕ້ອງສ້າງລາຍຊື່ຜູ້ຕິດຕໍ່ ແລະ ການສົ່ງອອກ CSV ໃນແອັບ, ແລ້ວ build ເພື່ອໃຫ້ມີ `dist/index.html`. ຄູ່ມື, ໜ້າ launch, ຮູບພາບ ແລະ demo ແມ່ນຜົນອອກແຍກກັນ. ຮູບພາບ ແລະ ວິດີໂອຕ້ອງການການບັນທຶກຈິງຫຼັງຈາກ UI ແລ່ນໄດ້.

## Resolve recipe

ຈາກໂຄງການທີ່ສ້າງແລ້ວ:

```bash
zealakit recipe resolve fetch-client --json
```

ໃນ `vite-react`, ຜົນທີ່ກວດແລ້ວເລືອກ `axios`. `fetch-client` ແມ່ນ intent, ບໍ່ແມ່ນ recipe id. ເບິ່ງ recipe ລ່ວງໜ້າກ່ອນນຳໄປໃຊ້:

```bash
zealakit add axios --dry-run
```

ການເບິ່ງລ່ວງໜ້າທີ່ກວດແລ້ວເພີ່ມ `src/lib/fetcher/index.ts` ແລະ `axios` ໃນ `package.json`. ມັນບໍ່ຕິດຕັ້ງ package.

`relational-storage` ໃນໂຄງການ `vite-react` ດຽວກັນປະຕິເສດ `drizzle-orm` ເພາະ recipe ນັ້ນບໍ່ຮອງຮັບ scope ຂອງ client. ໃນໂຄງການ `hono`, `relational-storage` ເລືອກ `drizzle-orm` ແລະ ຍັງລະບຸຂັ້ນຕອນ database ດ້ວຍມື. pilot ນັ້ນບໍ່ແມ່ນການຮອງຮັບທຸກ template.

intent ທີ່ບໍ່ຮູ້ຈັກອອກ `0` ໂດຍ `chosenId` ຖືກຕັ້ງເປັນ `null`. ອ່ານ `nextAction` ແທນການຖືວ່າ exit `0` ແມ່ນການກົງກັນ.

## ທົບທວນ artifact ແລະ ດຳເນີນຕໍ່

ເບິ່ງ inventory ລ່ວງໜ້າ, ແລ້ວຂຽນມັນ:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

dry run ພິມຫ້າລາຍການ ແລະ ບໍ່ຂຽນຫຍັງ: `app`, `guide`, `page`, `screenshot` ແລະ `demo`. ຮູບແບບທີ່ຂຽນສ້າງ `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

ກ່ອນໄຟລ໌ເຫຼົ່ານັ້ນມີ, ແຕ່ລະການກວດແມ່ນ `pending` ແລະ ຄຳສັ່ງອອກ `3`. ຫຼັງຈາກຜົນອອກມີແລ້ວ, ບັນທຶກ artifact ທີ່ກຳນົດໄດ້ ແລະ ຜ່ານດ້ວຍ `review --record-artifact <id>`. ຮູບພາບ ຫຼື ວິດີໂອຍັງຕ້ອງການ `--approve-creative` ຂອງທ່ານຫຼັງຈາກທ່ານທົບທວນແລ້ວ. ການເດີນຜ່ານໃນ [ກວດ deliverable](../deliverables/deliverables.lo-LA.md) ອະທິບາຍຜົນ stale ແລະ ການບັນທຶກທີ່ຍັງຂາດ.

ດຳເນີນຕໍ່ຈາກ summary ສັ້ນ:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` ແລະ `--feature` ຕ້ອງໃຊ້ຮ່ວມກັນ. summary ບອກການກະທຳຕໍ່ໄປ. ມັນບໍ່ build ແອັບຄືນ ແລະ ບໍ່ອະນຸມັດໄຟລ໌ສ້າງສັນ.

ຕໍ່ໄປ: [ເຮັດວຽກກັບ AI agent](../agents/agents.lo-LA.md).
