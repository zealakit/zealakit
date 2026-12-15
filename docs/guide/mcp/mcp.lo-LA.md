# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` ລັນເຊີບເວີ [Model Context Protocol](https://modelcontextprotocol.io) ເທິງ stdio ເພື່ອໃຫ້ coding agents ສາມາດວາງແຜນ, ສ້າງ, ອັບເດດ, ແລະ ກວດສອບໂປຣເຈັກດ້ວຍການເອີ້ນທີ່ມີໂຄງສ້າງ ແລະ ຜ່ານການກວດສອບ ແທນການເດົາ flags ຂອງ CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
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
| `create` | ແມ່ນ | ຕ້ອງການ `confirm: true`; ປະຕິເສດປາຍທາງທີ່ບໍ່ວ່າງ |
| `plan_stack` | ບໍ່ | ທົດລອງລັນຫຼາຍແອັບ `monorepo` (Node workspace) ຫຼື `polyrepo` (repos ຂ້າງຄຽງຂ້າມລະບົບນິເວດ) |
| `create_stack` | ແມ່ນ | ຕ້ອງການ `confirm: true`; ສ້າງ workspace `monorepo` ຫຼື repos ຂ້າງຄຽງ `polyrepo` ພາຍໃນ `--root` |
| `add` | ສະເພາະເມື່ອ `dryRun: false` | ເພີ່ມ recipes ໃສ່ໂປຣເຈັກ; ລາຍງານຂໍ້ຂັດແຍ່ງ, ບໍ່ເຄີຍຂຽນທັບຢ່າງງຽບໆ |
| `check` | ສະເພາະເມື່ອ `fix: true` | ກວດສອບຄວາມສອດຄ່ອງຂອງໂຄງສ້າງ/manifest/skill (`schema/check.schema.json`) |
| `doctor` | ບໍ່ | ກວດສອບສຸຂະພາບໂປຣເຈັກ (`zealakit.project.check()`); CLI `zealakit doctor` ເພີ່ມການກວດສອບ toolchain |
| `outdated` | ບໍ່ | ປຽບທຽບຊ່ວງ dependency ຂອງໂປຣເຈັກກັບ kit ປັດຈຸບັນ |
| `list_tools`, `tool_guide` | ບໍ່ | ເບິ່ງເຄື່ອງມືພາຍນອກ Lighthouse ທີ່ຄັດສັນ ແລະ ຄູ່ມືການຕິດຕັ້ງ/ຂັ້ນຕອນການເຮັດວຽກ |
| `upgrade_tools` | ບໍ່ | ກວດສອບລຸ້ນ upstream ໂດຍໃຊ້ TTL cache (`3`/`7`/`30` ມື້) ພ້ອມລະບົບສຳຮອງແບບອອບລາຍ |
| `list_skills` | ບໍ່ | ສະແດງລາຍການ progressive skills (`design-patterns`, `system-design`) ແລະ ສະຖານະການຕິດຕັ້ງ |
| `add_skill`, `upgrade_skills` | ສະເພາະເມື່ອ `dryRun: false` | ເບິ່ງຕົວຢ່າງ ຫຼື ຕິດຕັ້ງ/ອັບເກຣດ progressive skills ທີ່ຈັດການໂດຍ Zealakit ໂດຍບໍ່ແຕະຕ້ອງ skills ພາຍນອກ |

ກົດລະບຽບ: ທຸກເສັ້ນທາງແມ່ນທຽບກັບ `--root` ແລະ ຖືກແກ້ໄຂໂດຍຕິດຕາມ symlinks — ສິ່ງໃດທີ່ຫຼຸດອອກນອກຂອບເຂດຈະຖືກປະຕິເສດ. stdout ສົ່ງສະເພາະຂໍ້ຄວາມໂປຣໂຕຄໍເທົ່ານັ້ນ. ເຊີບເວີຖືກພັດທະນາໂດຍກົງເທິງ JSON-RPC/stdio (ບໍ່ມີການເພິ່ງພາ SDK) ເທິງພື້ນຖານຂອງ `zealakit/api`.
