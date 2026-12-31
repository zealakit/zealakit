# ເຊີບເວີ MCP

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` ແລ່ນເຊີບເວີ [Model Context Protocol](https://modelcontextprotocol.io) ທີ່ຈຳກັດຢູ່ໃນ root ຜ່ານ stdio JSON-RPC (ບໍ່ມີການເພິ່ງ SDK, ສ້າງເທິງ `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

ລົງທະບຽນໃນ `.mcp.json` (Claude Code) ຫຼື `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Tool (17)

| Tool | ຂຽນ? | ຈຸດປະສົງ |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | ບໍ່ | metadata ຂອງ catalog ດ້ວຍ filter ດຽວກັນກັບ `zealakit info` |
| `plan` | ບໍ່ | ເບິ່ງໄຟລ໌, package, ຕົວຂັດລ່ວງໜ້າ ແລະ ອອກ `planToken` |
| `create` | ແມ່ນ | scaffold ໂຄງການ (ຕ້ອງການ `confirm: true` + `planToken`; ປະຕິເສດເປົ້າໝາຍທີ່ບໍ່ວ່າງ) |
| `plan_stack` | ບໍ່ | ເບິ່ງ stack `monorepo` ຫຼື `polyrepo` ຫຼາຍແອັບລ່ວງໜ້າ ແລະ ອອກ `planToken` |
| `create_stack` | ແມ່ນ | scaffold stack ພາຍໃນ `--root` (ຕ້ອງການ `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | ເບິ່ງລ່ວງໜ້າ ຫຼື ເພີ່ມ recipe (`planToken` ຈຳເປັນເມື່ອນຳໄປໃຊ້; ເກັບໄຟລ໌ທີ່ຖືກແກ້) |
| `check` | `fix: true` | ການກວດຄວາມສອດຄ່ອງໂຄງສ້າງ/manifest/skill ແບບ offline (`schema/check.schema.json`) |
| `doctor` | ບໍ່ | ການກວດສຸຂະພາບໂຄງການ (CLI `doctor` ເພີ່ມການກວດ toolchain) |
| `outdated` | ບໍ່ | ປຽບຊ່ວງ dependency ທີ່ປະກາດກັບ kit ປັດຈຸບັນ |
| `list_tools`, `tool_guide` | ບໍ່ | ເຄື່ອງມືພາຍນອກ Lighthouse ແບບອ່ານຢ່າງດຽວ (`tool_guide` ແລ່ນປະຕູຄວາມປອດໄພກ່ອນຕິດຕັ້ງແບບ offline) |
| `upgrade_tools` | ບໍ່ | ກວດ release ຂອງ upstream ຜ່ານ cache TTL (`3`/`7`/`30`d); offline ເວັ້ນແຕ່ມີ `--allow-network` |
| `list_skills` | ບໍ່ | ລະບຸ 8 progressive skill ແລະ ສະຖານະການຕິດຕັ້ງ |
| `add_skill`, `upgrade_skills` | `dryRun: false` | ເບິ່ງລ່ວງໜ້າ ຫຼື ຕິດຕັ້ງ/ຍົກລະດັບ progressive skill ທີ່ Zealakit ຈັດການ (`planToken` ຈຳເປັນ) |
| `audit_skills` | ບໍ່ | ການກວດຄວາມປອດໄພແບບ static offline ຂອງ skill ໃນ workspace ແລະ ເອກະສານ agent |

## ກົດຄວາມປອດໄພ

- ທຸກ path ຖືກແກ້ໄຂທຽບກັບ `--root` ໂດຍຕາມ symlink; ການອອກນອກຂອບຖືກປະຕິເສດ.
- ທຸກການເອີ້ນທີ່ປ່ຽນຂໍ້ມູນ (`create`, `create_stack`, `add`, `check` ດ້ວຍ `fix: true`, `add_skill`, `upgrade_skills`) ຕ້ອງການ `planToken` ທີ່ server ອອກຈາກການ dry run ກ່ອນໜ້າ.
- ຄຳຕອບທີ່ມີເນື້ອຫາຂອງ workspace ຫຼື ພາຍນອກມີ `untrustedDataNotice` ຢູ່ລະດັບເທິງ.
- `--allow-destructive` ເປີດ `overwriteFiles` / `force`; stdout ສົ່ງສະເພາະຂໍ້ຄວາມຂອງ protocol.
