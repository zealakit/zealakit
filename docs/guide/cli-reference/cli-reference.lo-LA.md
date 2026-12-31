# ເອກະສານອ້າງອີງ CLI ຂອງ Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

ເອກະສານອ້າງອີງຄຳສັ່ງ, ກົດການຕັ້ງຄ່າ ແລະ ລະຫັດອອກສະບັບເຕັມສຳລັບ `zealakit` (`v1.0.0-beta.13`).

## ຂໍ້ກຳນົດ

- **Node.js 22.12+** ສຳລັບ CLI (template `nuxt` ຕ້ອງການ Node.js 22.22+).
- **toolchain ຂອງ ecosystem ແບບທາງເລືອກ:** Go 1.22+ · Python 3.11+ & [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust ສຳລັບ build native ຂອງ `bloom`.

## ແຜນທີ່ຄຳສັ່ງ

| ກຸ່ມ                        | ຄຳສັ່ງ                                             |
| ------------------------- | ------------------------------------------------ |
| ການສ້າງໂຄງການ              | `create`, `add`, `recipe`                        |
| ການກວດ ແລະ ບຳລຸງຮັກສາ       | `check`, `deps`, `outdated`, `doctor`            |
| ການວິເຄາະ ແລະ workflow     | `analyze`, `plan`, `review`, `workflow`          |
| Satellite ແລະ ການຕັ້ງຄ່າ     | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| skill, ເຄື່ອງມື ແລະ ການເຊື່ອມຕໍ່ | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## ການສ້າງໂຄງການ

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| ຕົວເລືອກ | ຄຳອະທິບາຍ |
| --- | --- |
| `-t, --template <id>` | id ຂອງ template ພື້ນຖານ (ຄ່າເລີ່ມຕົ້ນ: `vite-react`) |
| `-w, --with <recipes>` | recipe ID ຄັ່ນດ້ວຍຈຸດ (ຕົວຢ່າງ `oxc,zustand`) |
| `--ui <recipe>` | recipe id ຂອງ UI library (ຫຼື `none`; ຕົວຢ່າງ `react-native-reusables` ລວມ `nativewind`) |
| `--styling <recipe>` | recipe id ຂອງ styling (ຫຼື `none`) |
| `-y, --yes` | ບໍ່ໂຕ້ຕອບ; ປະຕິເສດເປົ້າໝາຍທີ່ບໍ່ວ່າງ (ຕ້ອງການຊື່ໂຄງການ) |
| `--force` | ຂຽນທັບໂຟນເດີເປົ້າໝາຍທີ່ບໍ່ວ່າງ |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` ຫຼື `bun` (monorepo ໃຊ້ `pnpm` ເປັນຄ່າເລີ່ມຕົ້ນ) |
| `--install` / `--no-install` | ແລ່ນການຕິດຕັ້ງ dependency (`go mod tidy` / `uv sync`); ປິດເມື່ອໃຊ້ `-y` ເວັ້ນແຕ່ສົ່ງ `--install` |
| `--git` / `--no-git` | ແລ່ນ `git init` ແລະ commit ທຳອິດ; ປິດເມື່ອໃຊ້ `-y` ເວັ້ນແຕ່ສົ່ງ `--git` |
| `--no-manifest` | ຂ້າມການຂຽນ `zealakit.json` |
| `--config <file>` | ໂຫຼດ `defaults` ຈາກໄຟລ໌ JSON ທີ່ລະບຸ |
| `--stack <members>` | ໂຄງສ້າງຫຼາຍແອັບ (ຕົວຢ່າງ `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (ຄ່າເລີ່ມຕົ້ນ, Node workspace) ຫຼື `polyrepo` (repo ຄູ່ຂ້າງຂ້າມ ecosystem) |
| `--turbo` | opt-in Turborepo (`turbo.json`) ສຳລັບ monorepo |
| `--in-place` / `--here` | scaffold ໃນໂຟນເດີປັດຈຸບັນ ແທນທີ່ `<project-name>/` |
| `--trust-external` | ອະນຸຍາດໃຫ້ດຶງ recipe ພາຍນອກຈາກ path/`github:` ແບບບໍ່ໂຕ້ຕອບ |
| `--dry-run` | ເບິ່ງລ່ວງໜ້າໂດຍບໍ່ຂຽນ (`0` ພ້ອມ, `3` ຖືກຂັດ) |
| `--json` | ສົ່ງ JSON envelope ອັນດຽວອອກ stdout ໂດຍ stderr ວ່າງ (ຕ້ອງການ `-y`, `-w`, `--ui`, `--styling`, `--dry-run` ຫຼື `--stack`) |
| `-h, --help` / `-V, --version` | ສະແດງຄວາມຊ່ວຍເຫຼືອ ຫຼື ຮຸ່ນ |

**ພຶດຕິກຳ:** ຊື່ຕາມກົດ npm (ຕົວພິມນ້ອຍ, ບໍ່ມີຍະຫວ່າງ). recipe ທີ່ຂັດກັນ ຫຼື ບໍ່ຖືກຕ້ອງລົ້ມເຫຼວກ່ອນມີການຂຽນ. ຜົນອອກຖືກວາງໃນໂຟນເດີຊົ່ວຄາວ, ກວດ, ແລ້ວ commit ແບບ atomic.

### `zealakit add <recipes...> [options]`

ເພີ່ມ recipe ເຂົ້າໂຄງການທີ່ມີຢູ່ (ຕ້ອງການ `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

ໄຟລ໌ທີ່ຖືກແກ້ຈະບໍ່ຖືກຂຽນທັບແບບງຽບ — ຂໍ້ຂັດແຍ່ງລາຍງານ patch ໃຫ້ນຳໄປໃຊ້ດ້ວຍມື (ຫຼື ສົ່ງ `--overwrite-files`). ປະຕິເສດ git tree ທີ່ບໍ່ສະອາດເວັ້ນແຕ່ສົ່ງ `--force`. Flag: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

ຂຽນ ແລະ ກວດ recipe ພາຍນອກແບບຂໍ້ມູນຢ່າງດຽວ (ບໍ່ມີ code ທີ່ປະຕິບັດໄດ້). ເບິ່ງ [recipe ພາຍນອກ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md).

`zealakit recipe resolve <intent> --json` ເລືອກ recipe ທີ່ເຂົ້າກັນໄດ້ສຳລັບ intent ໃນໂຄງການທີ່ມີຢູ່. `fetch-client` ສາມາດ resolve ເປັນ `axios`. `relational-storage` ສາມາດ resolve ເປັນ `drizzle-orm` ໄດ້ສະເພາະໃນ template ທີ່ເຂົ້າກັນ. ເບິ່ງລ່ວງໜ້າດ້ວຍ `zealakit add <recipe> --dry-run` ກ່ອນນຳໄປໃຊ້. [ການຕິດຕາມ feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.lo-LA.md) ສະແດງຄຳສັ່ງ Contact Desk ທີ່ກວດແລ້ວ.

---

## ການກວດ ແລະ ບຳລຸງຮັກສາ

### `zealakit check [dir]`

ການກວດຄວາມສອດຄ່ອງແບບ offline ທີ່ຄຸ້ມໂຄງສ້າງ, `zealakit.json`, dependency, `.env` / `.env.example` ທີ່ມີສະເພາະຄີ, namespace/LFS ຂອງ localization (ສຳລັບ `scope: game`), ແລະ skill ຂອງ agent:

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

ຍັງກວດສະມາຊິກ stack workspace (ຫຼື `--app <name>`). ອອກ `0` ເມື່ອສອດຄ່ອງ, `3` ເມື່ອມີຂໍ້ຜິດພາດ ຫຼື ຂາດ `zealakit.json`.

### `zealakit deps`

ການກວດ dependency ແບບອ່ານຢ່າງດຽວ, ແບບ opt-in, ແລະ ການວາງແຜນຍົກລະດັບແບບແບ່ງໄລຍະໃນ Node, Go, Python ແລະ Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

ບໍ່ແກ້ manifest/lockfile ແລະ ບໍ່ແລ່ນການຕິດຕັ້ງ; ສົ່ງ lifecycle script ແລະ metadata ພາຍນອກຜ່ານ `preInstallGate` ແລະ ຕ້ອງການການຢືນຢັນຈາກຜູ້ໃຊ້ຢ່າງຊັດເຈນກ່ອນຄຳສັ່ງຍົກລະດັບໃດໆ.

### `zealakit outdated` & `zealakit doctor`

- **`zealakit outdated`**: ປຽບຊ່ວງທີ່ປະກາດກັບ kit ທີ່ຕິດຕັ້ງ ໂດຍບໍ່ແກ້ໄຟລ໌ (`--cwd`, `--json`).
- **`zealakit doctor`**: ກວດ toolchain Node/Go/Python (`uv`); ພາຍໃນໂຄງການທີ່ສ້າງແລ້ວ, ແນບ `diagnostics[]` ຂອງຄວາມສອດຄ່ອງ, ການກວດ `.env`, `.cursor -> .agents`, ແລະ dependency ທີ່ຕິດຕັ້ງ. ອອກ `3` ເມື່ອລົ້ມເຫຼວ.

---

## ການວິເຄາະ ແລະ Workflow

ຄຳສັ່ງ offline ທີ່ບໍ່ໃຊ້ LLM, ສົ່ງ packet `--json` ຫຼື `--prompt` ແບບກຳນົດໄດ້ (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

packet ການຄົ້ນພົບ ແລະ ການວິເຄາະທຸລະກິດແບບລວມ:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` ສ້າງ artifact ເລີ່ມຕົ້ນທີ່ຍັງຂາດຢູ່ໃຕ້ `docs/product/` ໂດຍບໍ່ຂຽນທັບໄຟລ໌ທີ່ມີຢູ່.

### `zealakit plan`

packet ແຜນ Product Factory ແບບແບ່ງໄລຍະ (ແຍກຈາກ `create --dry-run`):

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` scaffold `docs/product/plan.md` ຫຼັກ ພ້ອມ `docs/product/plans/01-foundation.md`.

### `zealakit review`

ການທົບທວນແບບແຍກ offline ທີ່ລວມການກວດຄວາມປອດໄພ, ການກວດ manifest/license, ການເບິ່ງ doc/drift, `zealakit check`, ແລະ ສະຖານະ git (`review-report.md`):

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Fail-closed ດ້ວຍ exit `3` ເມື່ອມີຕົວຂັດ `P0`/ຄວາມປອດໄພ. ລວມ `resourceBudget` ທີ່ຄຳນວນຈາກ RAM/CPU ຂອງ host.

ຄຳສັ່ງ artifact ແຍກຈາກລາຍງານການທົບທວນ. ເບິ່ງລ່ວງໜ້າດ້ວຍ `zealakit review --init-artifacts F-EXPORT --dry-run`, ຂຽນ inventory ດ້ວຍຄຳສັ່ງດຽວກັນໂດຍບໍ່ມີ `--dry-run`, ແລ້ວແລ່ນ `zealakit review --check-artifacts --feature F-EXPORT`. ຍອມຮັບ artifact ທີ່ຜ່ານດ້ວຍ `zealakit review --record-artifact <id>`. ຮູບພາບ ແລະ ວິດີໂອຍັງຕ້ອງການ `--approve-creative` ຈາກມະນຸດ. ເບິ່ງ [ກວດ deliverable](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.lo-LA.md).

### `zealakit workflow [spec...]`

ຕົວປະສານງານບາງທີ່ສົ່ງຕໍ່ໄປ `/zlk-*` ໃນສາຂາຊອບແວ ແລະ media/3D ດ້ວຍຮາກ `analyze` ຮ່ວມອັນດຽວ, ຄ່າເລີ່ມຕົ້ນທີ່ບໍ່ສ້າງໂຟນເດີ (ບໍ່ເຄີຍສ້າງ `.zlak-flow/`), `none` ສຳລັບຂັ້ນຕອນທີ່ບໍ່ໄດ້ລະບຸ, ແລະ ການຖອຍໄປ `default model`:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

ຮູບແບບຫຍໍ້ໃນແຖວຮັບ `-`, `,`, `;`, `|`, `->` ແລະ ການຂຶ້ນແຖວໃໝ່ແບບໃຊ້ແທນກັນໄດ້. flag ຫຼັກ:

| ຕົວເລືອກ | ຄຳອະທິບາຍ |
| --- | --- |
| `--spec <text>` | ຮູບແບບຫຍໍ້ຂັ້ນຕອນ/model ໃນແຖວ ຫຼື prompt |
| `--branch <mode>` | `software` (ຄ່າເລີ່ມຕົ້ນ), `media`, ຫຼື `both` |
| `--steps <list>` | ຂັ້ນຕອນທີ່ເປີດໃຊ້ຄັ່ນດ້ວຍຈຸດ (`analyze,design,plan,coding,media,review,commit`), `all`, ຫຼື `none` |
| `--coder <profile>` / `--model <id>` | ການຂຽນທັບ coder ຫຼື model ລະດັບ workflow |
| `--step-models <map>` | ການຂຽນທັບ model ຕໍ່ຂັ້ນຕອນ (`step=model,step2=model2`) |
| `--review-deep` | ສົ່ງການທົບທວນໄປ `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | ຂີດຈຳກັດຮອບ (ສູງສຸດ: `5`) ແລະ ຮອບປັດຈຸບັນ (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | ຂີດຈຳກັດ sub-agent ແລະ ລະດັບນ້ຳໜັກ (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | ຄ່າເລີ່ມຕົ້ນ `off` (ບໍ່ຢຸດ); `per-step` ຢຸດຫຼັງແຕ່ລະຂັ້ນຕອນທີ່ເປີດ |
| `--approve <gate>` | ອະນຸມັດ `commit`, `media-export`, ຫຼື `step:<step>` (ໃຊ້ຊ້ຳໄດ້) |
| `--external-export` / `--user-prompt <text>` | ຕ້ອງການການອະນຸມັດການສົ່ງອອກ / ກວດຈຸດປະສົງ prompt ຕໍ່ຂັ້ນຕອນ |
| `--dry-run` / `--json` / `--prompt` | ເບິ່ງລ່ວງໜ້າໂດຍບໍ່ປ່ຽນ ຫຼື ສົ່ງ packet ທີ່ມີໂຄງສ້າງ |
| `--summary` / `--feature <id>` | ການສົ່ງຕໍ່ feature ແບບສັ້ນ; ທັງສອງ flag ຕ້ອງໃຊ້ຮ່ວມກັນ. `--json` ໂດຍບໍ່ມີ `--summary` ອອກ `2` |

---

## Satellite ແລະ ການຕັ້ງຄ່າ

pack satellite ແບບເປີດໃຊ້ຕາມຄວາມຕ້ອງການພິມ prompt ຢືນຢັນ 3 ທາງເລືອກ (exit `3`) ເມື່ອຍັງບໍ່ໄດ້ຕິດຕັ້ງ — ບໍ່ເຄີຍຕິດຕັ້ງອັດຕະໂນມັດ:

- **`zealakit uxui`** — spec UX/UI ແບບຂໍ້ຄວາມຢ່າງດຽວ (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — spec, storyboard, cue sheet ແລະ QA ແບບ offline (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — ໂຄງສ້າງ scene 3D, ງົບ PBR/LOD ແລະ ການກວດ (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — ສະແດງ pack ທີ່ຕິດຕັ້ງແລ້ວ, ແລ້ວເພີ່ມ pack ທີ່ຂາດ ແລະ ຖອນ pack ທີ່ບໍ່ໄດ້ເລືອກອີກ. `--all` ເກັບທຸກ pack. `--packs` ເກັບລາຍການທີ່ຄັ່ນດ້ວຍຈຸດ. `--packs none` ຖອນທຸກ pack ທີ່ setup ຕິດຕັ້ງ. `--dry-run` ພິມແຜນການເພີ່ມ ແລະ ການຖອນ ແລະ ບໍ່ປ່ຽນຫຍັງ.

---

## skill, ເຄື່ອງມື, MCP ແລະ Info

### `zealakit skill`

ຕິດຕັ້ງ router skill ທີ່ມາພ້ອມເຂົ້າ `.agents/skills/zealakit/` (symlink ໄປ `.cursor -> .agents`) ແລະ ຈັດການ 8 progressive skill ແບບ opt-in (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`):

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

ຕິດຕັ້ງ plugin ຂອງ host ທີ່ມາພ້ອມ. `zealakit plugin install` ຕິດຕັ້ງທຸກ host ທີ່ກວດພົບ. ຊື່ host ຕິດຕັ້ງອັນໜຶ່ງໃນ `claude`, `codex`, `dsh`, `antigravity`, ຫຼື `grok`. ແລ່ນຄຳສັ່ງດຽວກັນອີກຄັ້ງເພື່ອປັບ plugin ທີ່ຕິດຕັ້ງແລ້ວ. `--force` ຕິດຕັ້ງ plugin ຂອງ host ທີ່ມີຢູ່ແລ້ວຄືນ.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (Lighthouse Catalog)

ການຄົ້ນພົບເຄື່ອງມືພາຍນອກທີ່ຄັດໄວ້ແບບ opt-in ແລະ ອ່ານຢ່າງດຽວ (`graphify`, `archify`, `dify`, `sculta`). ຂ້າມການຄົ້ນຫາແບບລ່ວງໜ້າເມື່ອມີເຄື່ອງມື/skill ທີ່ທຽບເທົ່າແລ້ວ ເວັ້ນແຕ່ຖືກຂໍ ຫຼື ກຳລັງແລ່ນປະຕູຄວາມປອດໄພກ່ອນຕິດຕັ້ງ:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` ຊອກ plugin, skill ຫຼື ເຄື່ອງມື 3D ທີ່ມີຢູ່ແລ້ວ. ຖ້າມີ, ໃຫ້ໃຊ້ມັນ. ຖ້າບໍ່ມີ, ໃຫ້ແນະນຳ Sculta. Zealakit ບໍ່ຕິດຕັ້ງ Sculta.

### `zealakit mcp` & `zealakit info`

- **`zealakit mcp --root <dir>`**: ແລ່ນ MCP server ແບບ stdio ທີ່ຈຳກັດຢູ່ໃນ root (`--read-only`, `--allow-network`, `--allow-destructive`). ເບິ່ງ [ເຊີບເວີ MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md).
- **`zealakit info --json`**: ສົ່ງ template, recipe, ecosystem, ໝວດ ແລະ ກົດຄວາມເຂົ້າກັນ (`schemaVersion: 5`). filter (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) ລວມກັນແບບ AND. ສົ່ງ `--protocol --json` ເພື່ອສະຖານະ Satellite Protocol v1.

---

## ການຕັ້ງຄ່າ (`zealakit.json` ແລະ ຄ່າເລີ່ມຕົ້ນ)

ໂຄງການທີ່ສ້າງບັນທຶກ `kitVersion`, `template`, `recipes`, `requestedRecipes` ແລະ `createdAt` ໃນ `zealakit.json` (`--no-manifest` ຂ້າມມັນ). ຄ່າເລີ່ມຕົ້ນຂອງ CLI ໂຫຼດຈາກ `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json`, ຫຼື `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## ລະຫັດອອກ

| ລະຫັດ | ຄວາມໝາຍ                                                   |
| ---- | --------------------------------------------------------- |
| `0`  | ສຳເລັດ, ຫຼື prompt ໂຕ້ຕອບຖືກຍົກເລີກ                              |
| `1`  | ຂໍ້ຜິດພາດພາຍໃນທີ່ບໍ່ຄາດຄິດ                                        |
| `2`  | ການໃຊ້ບໍ່ຖືກຕ້ອງ (flag ທີ່ບໍ່ຮູ້ຈັກ, ຄ່າຜິດ, recipe ທີ່ຂັດກັນ)              |
| `3`  | ການກວດຄວາມຖືກຕ້ອງ, ຄວາມເຂົ້າກັນ, ປະຕູຄວາມປອດໄພ, ຫຼື `check` ລົ້ມເຫຼວ |

ລະຫັດອອກເປັນສ່ວນຂອງສັນຍາຄວາມສະຖຽນ — ເບິ່ງ [ສັນຍາຄວາມສະຖຽນ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md).
