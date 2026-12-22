# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

ຄູ່ມືອ້າງອີງຄຳສັ່ງ, ກົດລະບຽບການຕັ້ງຄ່າ ແລະ ລະຫັດອອກ (exit codes) ສະບັບເຕັມສຳລັບ `zealakit`.

## Requirements

- **Node.js 22.12+** ສຳລັບ CLI (template `nuxt` ຕ້ອງການ Node.js 22.22+).
- **Go 1.22+** ສຳລັບ Go templates (ທາງເລືອກສຳລັບ ecosystem ອື່ນ).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** ສຳລັບ Python templates (ທາງເລືອກສຳລັບ ecosystem ອື່ນ).
- **Rust (`rustup` / `cargo`)** ສຳລັບ Rust templates ແລະ `tauri-shell` (ທາງເລືອກສຳລັບ ecosystem ອື່ນ).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| ຕົວເລືອກ | ຄຳອະທິບາຍ |
| --- | --- |
| `-t, --template <id>` | ເລືອກ base template ດ້ວຍຕົນເອງ (ຄ່າເລີ່ມຕົ້ນ: `vite-react`) |
| `-w, --with <recipes>` | recipe ID ທີ່ຂັ້ນດ້ວຍເຄື່ອງໝາຍຈຸດ (ຕົວຢ່າງ: `oxc,zustand`) |
| `--ui <recipe>` | UI library recipe id (or `none`; e.g. `react-native-reusables` auto-includes `nativewind`) |
| `--styling <recipe>` | Styling system recipe id (or `none`; e.g. `nativewind`) |
| `-y, --yes` | ໂໝດບໍ່ໂຕ້ຕອບ; ປະຕິເສດໂຟນເດີປາຍທາງທີ່ບໍ່ວ່າງ (ຕ້ອງການຊື່ໂປຣເຈັກ) |
| `--force` | ຂຽນທັບໂຟນເດີປາຍທາງທີ່ບໍ່ວ່າງໂດຍບໍ່ຕ້ອງຖາມ |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` ຫຼື `bun` ສຳລັບການຕິດຕັ້ງ ແລະ ຂັ້ນຕອນຕໍ່ໄປ (ຄ່າເລີ່ມຕົ້ນ: ກວດຈັບອັດຕະໂນມັດ; monorepos ໃຊ້ `pnpm` ເປັນຄ່າເລີ່ມຕົ້ນ) |
| `--install` / `--no-install` | ຕິດຕັ້ງ dependencies ຫຼັງຈາກສ້າງ (`go mod tidy` / `uv sync`). ຖາມເມື່ອໂຕ້ຕອບ; ປິດເມື່ອໃຊ້ `-y` |
| `--git` / `--no-git` | ແລ່ນ `git init` ແລະ commit ເລີ່ມຕົ້ນ. ຖາມເມື່ອໂຕ້ຕອບ; ປິດເມື່ອໃຊ້ `-y` |
| `--no-manifest` | ບໍ່ຂຽນ `zealakit.json` ລົງໃນໂປຣເຈັກ |
| `--config <file>` | ໂຫຼດ `defaults` ຈາກໄຟລ໌ JSON ການຕັ້ງຄ່າທີ່ລະບຸ |
| `--stack <members>` | ໂຄງສ້າງຫຼາຍແອັບ (ຕົວຢ່າງ: `web=next,api=hono`) |
| `--mode <mode>` | ໂຄງສ້າງຫຼາຍແອັບສຳລັບ `--stack`: `monorepo` (ຄ່າເລີ່ມຕົ້ນ, Node workspace) ຫຼື `polyrepo` (repo ຄຽງຄູ່ກັນຂ້າມ ecosystem) |
| `--turbo` | ເປີດໃຊ້ Turborepo (`turbo.json`) ສຳລັບການສ້າງ monorepo |
| `--in-place` / `--here` | ສ້າງລົງໃນໂຟນເດີປັດຈຸບັນແທນການສ້າງ `<project-name>/` |
| `--trust-external` | ເຊື່ອຖື ແລະ ດຶງ recipe ພາຍນອກຈາກ path/`github:` ແບບບໍ່ໂຕ້ຕອບ |
| `--json` | ສຳລັບໂໝດບໍ່ໂຕ້ຕອບເທົ່ານັ້ນ (ຕ້ອງການ `-y`, `-w`, `--ui`, `--styling`, `--dry-run`, ຫຼື `--stack`): ຜົນລັບ JSON ດຽວ ຫຼື `{ ok: false, error }` ໃນ stdout, stderr ວ່າງ |
| `--dry-run` | ເບິ່ງຕົວຢ່າງແຜນການໂດຍບໍ່ຂຽນໄຟລ໌ |
| `-h, --help` | ສະແດງຄຳຊ່ວຍເຫຼືອ |
| `-V, --version` | ສະແດງເວີຊັນ |

### Rules

- ຊື່ໂປຣເຈັກປະຕິບັດຕາມກົດການຕັ້ງຊື່ npm (ຕົວພິມນ້ອຍ, ບໍ່ມີຍະຫວ່າງ) ແລະ ບໍ່ສາມາດໃຊ້ຊື່ module ສະຫງວນຂອງ Windows/ecosystem.
- ໂຟນເດີທີ່ມີຢູ່ແລ້ວ ແລະ ບໍ່ວ່າງຈະຖາມກ່ອນຂຽນທັບ; ເມື່ອໃຊ້ `-y` ຈະຖືກປະຕິເສດເວັ້ນເສຍແຕ່ໃຊ້ `--force`.
- recipe ທີ່ບໍ່ຖືກຕ້ອງ ຫຼື ຂັດແຍ່ງກັນຈະຖືກປະຕິເສດ **ກ່ອນ** ທີ່ຈະມີການຂຽນໄຟລ໌ໃດໆ.
- ການສ້າງຈະຈັດກຽມໃນໂຟນເດີຊົ່ວຄາວ, ກວດສອບຜົນໄດ້ຮັບ, ແລ້ວຈຶ່ງ commit — ການແລ່ນທີ່ລົ້ມເຫຼວຈະບໍ່ປະໂປຣເຈັກໃໝ່ທີ່ຂຽນຄ້າງໄວ້.
- `--dry-run` ໃຊ້ການແກ້ໄຂ ແລະ ການກວດສອບແບບດຽວກັບການແລ່ນຈິງ, ພິມຕົວຢ່າງ, ແລະ ອອກດ້ວຍ `0` ເມື່ອພ້ອມ ຫຼື `3` ເມື່ອຖືກບລັອກ.

---

## `zealakit check`

ກວດສອບໂຄງສ້າງ, manifest, dependency, `.env` / `.env.example` ທີ່ມີສະເພາະ key, i18n, layout shell, ແລະ ຄວາມສອດຄ່ອງຂອງ AI-agent skill/ເອກະສານ ທຽບກັບ `zealakit.json` (ອອບໄລນ໌ເປັນຄ່າເລີ່ມຕົ້ນ):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

ອອກດ້ວຍ `0` ເມື່ອຖືກຕ້ອງຕາມກົດ ແລະ `3` ເມື່ອມີຂໍ້ຜິດພາດ ຫຼື ຂາດ `zealakit.json`. ຍັງກວດສອບທຸກສະມາຊິກ stack workspace ຫຼື `--app <name>` ນຳອີກ.

---

## `zealakit skill`

ຕິດຕັ້ງ agent skill ທີ່ມາພ້ອມກັບ Zealakit (`skills/zealakit/SKILL.md` ແລະ `reference.md`) ລົງໃນ `.agents/skills/zealakit/` (ແລະ symlink `.cursor -> .agents`) ແລະ ຈັດການ progressive skills (`grill-me`, `design-patterns`, `system-design`):

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

ຊອກຫາເຄື່ອງມືນັກພັດທະນາພາຍນອກທີ່ຄັດສັນມາ (`open-code-review`, `graphify`, `token-economizer`, `ponytail`, `claude-bughunter`, `dify`). ການຄົ້ນຫາເປັນແບບ **ເລືອກໃຊ້ເອງ (opt-in) ແລະ ອ່ານຢ່າງດຽວ (read-only)** ເທົ່ານັ້ນ (ບໍ່ເຄີຍຕິດຕັ້ງອັດຕະໂນມັດລົງໃນການຕັ້ງຄ່າ harness ຂອງເຄື່ອງຫຼັກ): ຂ້າມການຄົ້ນຫາລ່ວງໜ້າເມື່ອມີ plugin, skill ຫຼື CLI ທີ່ທຽບເທົ່າເປີດໃຊ້ຢູ່ແລ້ວ ເວັ້ນເສຍແຕ່ຖືກຮ້ອງຂໍໂດຍກົງ ຫຼື ກຳລັງລັນການກວດສອບກ່ອນຕິດຕັ້ງ. `guide` ຈະລັນ **ດ່ານກວດຄວາມປອດໄພ ແລະ prompt-injection ກ່ອນຕິດຕັ້ງ** ແບບອອບໄລນ໌ພ້ອມຄຳເຕືອນຂໍ້ມູນທີ່ບໍ່ໜ້າເຊື່ອຖື, ແລະ `upgrade` ຕິດຕາມລຸ້ນ upstream ດ້ວຍ TTL cache ພາຍໃນ (`3`/`7`/`30` ມື້, ຄ່າເລີ່ມຕົ້ນ `7`) ພ້ອມລະບົບສຳຮອງອອບໄລນ໌:

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

ເພີ່ມ recipes ໃສ່ໂປຣເຈັກທີ່ມີຢູ່ແລ້ວ (ຕ້ອງການ `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` ຈະສ້າງໃໝ່ທັງແບບມີ ແລະ ບໍ່ມີ recipes ໃໝ່ ແລ້ວນຳໃຊ້ສະເພາະສ່ວນທີ່ຕ່າງກັນ. ໄຟລ໌ທີ່ທ່ານແກ້ໄຂຈະບໍ່ຖືກຂຽນທັບແບບງຽບໆ: ຂໍ້ຂັດແຍ່ງຈະຖືກສະແດງພ້ອມ patch ເພື່ອນຳໃຊ້ດ້ວຍຕົນເອງ (ຫຼື ໃສ່ `--overwrite-files`). ປະຕິເສດ git tree ທີ່ບໍ່ສະອາດເວັ້ນເສຍແຕ່ໃສ່ `--force`. ຕົວເລືອກ: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: ປຽບທຽບຊ່ວງ dependency ທີ່ປະກາດໄວ້ກັບ kit ປັດຈຸບັນ (`package | project | kit | source | status`, ຫຼື `--json`) ໂດຍບໍ່ແກ້ໄຂໄຟລ໌.
- **`zealakit doctor`**: ກວດສອບ toolchains ຂອງ Node/Go/Python (`uv`); ພາຍໃນໂປຣເຈັກທີ່ສ້າງຂຶ້ນ, ຈະແນບ `diagnostics[]`, `.env` ທຽບກັບ `.env.example`, `.cursor -> .agents`, ແລະ dependencies ທີ່ຕິດຕັ້ງແລ້ວ. ຄວາມລົ້ມເຫຼວຈະອອກດ້ວຍ `3`.
- **`zealakit info --json`**: ພິມ templates, recipes, ecosystems, categories, ແລະ ກົດຄວາມເຂົ້າກັນໄດ້ (`schemaVersion: 5`). ຕົວກອງ (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) ຈະລວມກັນດ້ວຍຄວາມໝາຍ AND.
- **`zealakit mcp --root <dir>`**: ລັນເຊີບເວີ MCP ຜ່ານ stdio ທີ່ຈຳກັດຂອບເຂດຢູ່ໃນ `--root` (`--read-only`, `--allow-network`, `--allow-destructive`) — ເບິ່ງ [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md).

---

## Configuration (`zealakit.json` & Defaults)

ທຸກໂປຣເຈັກທີ່ສ້າງຂຶ້ນຈະບັນທຶກ `kitVersion`, `template`, `recipes`, `requestedRecipes`, ແລະ `createdAt` ໃນ `zealakit.json`. `$schema` ຊີ້ໄປທີ່ `./node_modules/zealakit/schema/zealakit.schema.json` ເມື່ອມີຢູ່ໃນເຄື່ອງ, ຫຼື ກັບໄປໃຊ້ URL schema ທີ່ຜູກກັບ `kitVersion`. ປິດການໃຊ້ງານດ້ວຍ `--no-manifest`.

ຄ່າເລີ່ມຕົ້ນໂຫຼດຈາກ `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json`, ແລະ `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| ລະຫັດ | ຄວາມໝາຍ                                                |
| ---- | ------------------------------------------------------ |
| `0`  | ສຳເລັດ, ຫຼື ຜູ້ໃຊ້ຍົກເລີກການຖາມແບບໂຕ້ຕອບ                        |
| `1`  | ຂໍ້ຜິດພາດພາຍໃນທີ່ບໍ່ຄາດຄິດ                                     |
| `2`  | ການໃຊ້ງານບໍ່ຖືກຕ້ອງ (flag ທີ່ບໍ່ຮູ້ຈັກ, ຄ່າບໍ່ຖືກຕ້ອງ, recipes ຂັດແຍ່ງກັນ) |
| `3`  | ການກວດສອບຄວາມຖືກຕ້ອງ, ຄວາມເຂົ້າກັນໄດ້ ຫຼື ການກວດສອບໂປຣເຈັກລົ້ມເຫຼວ |

ລະຫັດອອກເປັນສ່ວນໜຶ່ງຂອງສັນຍາຄວາມໝັ້ນຄົງ — ເບິ່ງ [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md).
