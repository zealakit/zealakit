# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` ລັນເຊີບເວີ [Model Context Protocol](https://modelcontextprotocol.io) ເທິງ stdio ເພື່ອໃຫ້ coding agents ສາມາດວາງແຜນ, ສ້າງ, ອັບເດດ, ແລະ ກວດສອບໂປຣເຈັກດ້ວຍການເອີ້ນທີ່ມີໂຄງສ້າງ ແລະ ຜ່ານການກວດສອບ ແທນການເດົາ flags ຂອງ CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

ລົງທະບຽນມັນ, ຕົວຢ່າງໃນ Claude Code (`.mcp.json`) ຫຼື Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | ບໍ່ | Metadata ພ້ອມຕົວກອງດຽວກັນກັບ `zealakit info` |
| `plan` | ບໍ່ | ໄຟລ໌, ແພັກເກັດ, ການກວດສອບ, ແລະ ຕົວຂັດຂວາງສຳລັບໂປຣເຈັກໃໝ່ |
| `create` | ແມ່ນ | ຕ້ອງການ `confirm: true` ແລະ `planToken` ຈາກ `plan`; ປະຕິເສດປາຍທາງທີ່ບໍ່ວ່າງ |
| `plan_stack` | ບໍ່ | ທົດລອງລັນຫຼາຍແອັບ `monorepo` (Node workspace) ຫຼື `polyrepo` (repos ຂ້າງຄຽງຂ້າມລະບົບນິເວດ) |
| `create_stack` | ແມ່ນ | ຕ້ອງການ `confirm: true` ແລະ `planToken` ຈາກ `plan_stack`; ສ້າງ workspace `monorepo` ຫຼື repos ຂ້າງຄຽງ `polyrepo` ພາຍໃນ `--root` |
| `add` | ສະເພາະເມື່ອ `dryRun: false` | ເພີ່ມ recipes ໃສ່ໂປຣເຈັກ (`dryRun: false` ຕ້ອງການ `planToken`); ລາຍງານຂໍ້ຂັດແຍ່ງ, ບໍ່ເຄີຍຂຽນທັບຢ່າງງຽບໆ |
| `check` | ສະເພາະເມື່ອ `fix: true` | ກວດສອບຄວາມສອດຄ່ອງຂອງໂຄງສ້າງ/manifest/skill (`schema/check.schema.json`) |
| `doctor` | ບໍ່ | ກວດສອບສຸຂະພາບໂປຣເຈັກ (`zealakit.project.check()`); CLI `zealakit doctor` ເພີ່ມການກວດສອບ toolchain |
| `outdated` | ບໍ່ | ປຽບທຽບຊ່ວງ dependency ຂອງໂປຣເຈັກກັບ kit ປັດຈຸບັນ |
| `list_tools`, `tool_guide` | ບໍ່ | ເຄື່ອງມືພາຍນອກ Lighthouse ແບບ opt-in ແລະ read-only (ຂ້າມການຄົ້ນຫາລ່ວງໜ້າເມື່ອມີ plugin/skill/CLI ທຽບເທົ່າຢູ່ແລ້ວ; `tool_guide` ຮອງຮັບ `localDir?` ແລະ ລັນດ່ານກວດຄວາມປອດໄພກ່ອນຕິດຕັ້ງແບບອອບລາຍພ້ອມຄຳເຕືອນຂໍ້ມູນທີ່ບໍ່ໜ້າເຊື່ອຖື, ບໍ່ເຄີຍຕິດຕັ້ງອັດຕະໂນມັດ) |
| `upgrade_tools` | ບໍ່ | ກວດສອບລຸ້ນ upstream ໂດຍໃຊ້ TTL cache (`3`/`7`/`30` ມື້); ເລີ່ມຕົ້ນແບບອອບລາຍໃນ MCP ເວັ້ນເສຍແຕ່ໃສ່ `--allow-network` |
| `list_skills` | ບໍ່ | ສະແດງລາຍການ progressive skills (`design-patterns`, `system-design`) ແລະ ສະຖານະການຕິດຕັ້ງ |
| `add_skill`, `upgrade_skills` | ສະເພາະເມື່ອ `dryRun: false` | ເບິ່ງຕົວຢ່າງ ຫຼື ຕິດຕັ້ງ/ອັບເກຣດ progressive skills ທີ່ຈັດການໂດຍ Zealakit (`dryRun: false` ຕ້ອງການ `planToken`) ໂດຍບໍ່ແຕະຕ້ອງ skills ພາຍນອກ |
| `audit_skills` | ບໍ່ | ກວດສອບຄວາມປອດໄພແບບ static ອອບລາຍສຳລັບ skills/ເອກະສານ agent ໃນ workspace ຫຼື ໂຟນເດີ skill ແຍກພາຍໃນ `--root` |

ກົດລະບຽບ: ທຸກເສັ້ນທາງແມ່ນທຽບກັບ `--root` ແລະ ຖືກແກ້ໄຂໂດຍຕິດຕາມ symlinks — ສິ່ງໃດທີ່ຫຼຸດອອກນອກຂອບເຂດຈະຖືກປະຕິເສດ. ເຄື່ອງມືຂຽນ (`create`, `create_stack`, `add`, `add_skill`, `upgrade_skills`) ຕ້ອງການ `planToken` ຈາກການທົດລອງກ່ອນໜ້າ, ແລະ ຜົນລັບຈາກ workspace/ພາຍນອກຈະມີຂອບເຕືອນຂໍ້ມູນທີ່ບໍ່ໜ້າເຊື່ອຖື. ໃຊ້ `--read-only` ເພື່ອປິດເຄື່ອງມືຂຽນທັງໝົດ, `--allow-network` ເພື່ອອະນຸຍາດການກວດສອບຜ່ານເຄືອຂ່າຍໃນ `upgrade_tools`, ແລະ `--allow-destructive` ເພື່ອເປີດໃຊ້ `overwriteFiles`/`force`. stdout ສົ່ງສະເພາະຂໍ້ຄວາມໂປຣໂຕຄໍເທົ່ານັ້ນ. ເຊີບເວີຖືກພັດທະນາໂດຍກົງເທິງ JSON-RPC/stdio (ບໍ່ມີການເພິ່ງພາ SDK) ເທິງພື້ນຖານຂອງ `zealakit/api`.
