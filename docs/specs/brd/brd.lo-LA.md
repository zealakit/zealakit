# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**ສະຖານະເອກະສານ:** ນຳໃຊ້ແລ້ວ / ປະຫວັດ (`1.0.0-beta.6` ໃນ `feat/ai-agent-compliance-pivot`)  
**Repository:** `zealakit` (root workspace)  
**Baseline commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**ເປົ້າໝາຍສຳຄັນ:** `1.0.0-beta.6` (ປັບທິດທາງ + ເຄື່ອງມືກວດສອບຄວາມສອດຄ່ອງ + ເສີມຄວາມປອດໄພ P0/P1) → `1.0.0` (ສັນຍາທີ່ໝັ້ນຄົງ)  
**ວັນທີ:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit ໃນປັດຈຸບັນດຳເນີນການເປັນເຄື່ອງມືສ້າງໂຄງຮ່າງໂປຣເຈັກຫຼາຍລະບົບນິເວດ (Node/TypeScript, Go, Python) ທີ່ອີງໃສ່ recipe ປະກອບດ້ວຍສີ່ package (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), ສີ່ພື້ນຜິວ (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), 14 template ພື້ນຖານ ແລະ 43 recipe ທີ່ປະກອບເຂົ້າກັນໄດ້.

ລະຫັດປະມານ 5,300 ແຖວໃນ `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**` ແລະ 18 ໂມດູນຄ່າຄົງທີ່ສະເພາະ discovery ໄດ້ຈັດຕັ້ງປະຕິບັດ **Project Discovery** — ຊຸດຄຳຖາມແບບກຳນົດແນ່ນອນ, ເຄື່ອງມືໃຫ້ຄະແນນ template/recipe ແບບຖ່ວງນ້ຳໜັກ ແລະ ບ່ອນເກັບຄຳຕິຊົມເຊສຊັນໃນເຄື່ອງທີ່ສ້າງຂຶ້ນໃນເບື້ອງຕົ້ນເພື່ອຊ່ວຍຜູ້ໃຊ້ທີ່ບໍ່ແມ່ນສາຍເຕັກນິກເລືອກ stack.

### 1.2 Why Pivot Now

1. **ການຈັບຄູ່ເຈດຕະນາທີ່ຊ້ຳຊ້ອນ:** AI coding agent (Claude Code, Cursor, Codex, OpenCode) ສາມາດອະນຸມານການເລືອກ stack ໂດຍກົງຈາກບໍລິບົດຂອງ repository ແລະ ຄວາມຕ້ອງການພາສາທຳມະຊາດໄດ້ແລ້ວ. ການຮັກສາຕົ້ນໄມ້ຄຳຖາມ, ນ້ຳໜັກຄະແນນ ແລະ metadata ຂອງ profile ແບບຂະໜານພາຍໃນ Zealakit ເປັນການເຮັດຊ້ຳການໃຫ້ເຫດຜົນທີ່ agent ເຮັດໄດ້ຕາມທຳມະຊາດ ໃນຂະນະທີ່ສ້າງພື້ນຜິວຂະໜາດໃຫຍ່ (`profiles`, `discovery`, ເຄື່ອງມື MCP `recommend`, 16 ຊຸດ unit test) ເຊິ່ງເຮັດໃຫ້ການເພີ່ມ template ແລະ ລະບົບນິເວດໃໝ່ຊ້າລົງ (ສັງເກດວ່າ template Python ໃນປັດຈຸບັນຕັ້ງຄ່າ `discoverable: false` ແລະ ຂາດການຄອບຄຸມຂອງ Discovery).
2. **ສິ່ງທີ່ agent ແລະ ທີມຂາດແທ້ໆ:** Agent ຕ້ອງການ **ການປະຕິບັດທີ່ກຳນົດແນ່ນອນ ແລະ ໂຄງສ້າງທີ່ກວດສອບໄດ້**, ບໍ່ແມ່ນຕົວຊ່ວຍແນະນຳ:
   - ການກວດສອບລາຍການແບບມີໂຄງສ້າງ (`info --json`, `list_templates`, `list_recipes`).
   - ການສະແດງຕົວຢ່າງ dry-run ແບບບັງຄັບ (`plan --json`, `add --dry-run --json`) ກ່ອນຂຽນລົງດິສກ໌.
   - **ຕົວກວດສອບໂຄງສ້າງ ແລະ ຄວາມສອດຄ່ອງ** ທີ່ຊັດເຈນ ແລະ fail-closed (`zealakit check` `[NEW]` + `zealakit doctor` ທີ່ອັບເກຣດແລ້ວ) ເຊິ່ງສົ່ງຄືນການວິນິດໄສທີ່ເຄື່ອງອ່ານໄດ້ (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`) ເພື່ອໃຫ້ agent ສາມາດກວດສອບ ແລະ ແກ້ໄຂໂປຣເຈັກທີ່ສ້າງຂຶ້ນດ້ວຍຕົນເອງໃນວົງຈອນທີ່ກຳນົດແນ່ນອນ (ຕາມລະບຽບວິໄນ agent-workflow ຂອງ `archify`: ການປະຕິບັດທີ່ນຳພາໂດຍ skill, ສັນຍາ JSON ທີ່ມີໂຄງສ້າງ, ການວາງແຜນກ່ອນຂຽນ ແລະ ການກວດສອບໂຄງສ້າງອັດຕະໂນມັດ).
   - **Zealakit Agent Skill (`SKILL.md`)** ລະດັບໜຶ່ງສຳລັບຜູ້ໃຊ້ ເພື່ອສອນ agent ກ່ຽວກັບຂັ້ນຕອນ inspect → plan → gate → verify → remediate → stop ຢ່າງຖືກຕ້ອງ.
3. **ໜີ້ສິນການເສີມຄວາມປອດໄພກ່ອນ `1.0.0`:** ການກວດສອບ codebase ທັງໝົດໄດ້ພົບຊ່ອງຫວ່າງ P0/P1 ໃນການຄວບຄຸມຄວາມໄວ້ວາງໃຈ recipe ພາຍນອກ (ການປະຕິບັດ network/tar ກ່ອນການຢືນຢັນຈາກຜູ້ໃຊ້), ການຈຳກັດ path ຂອງ MCP `plan`, ການຍົກລະດັບສິດ `install: true` ໃນ `zealakit.config.json`, ການແຍກ registry adapter ລະຫວ່າງ instance `createZealakit()`, ຄວາມເສຍຫາຍຂອງ array/comment ໃນ Python TOML, ຊ່ອງຫວ່າງຄວາມປອດໄພ/rollback ຂອງ `monitor/server.ts` ແລະ ຄວາມສອດຄ່ອງຂອງ CI/schema ໃນ Python.

### 1.3 Strategic Direction

ປັບຕຳແໜ່ງ Zealakit ໃໝ່ເປັນ **AI-Agent-First Project Scaffolder & Structure Compliance Tool** ທີ່:

1. **ຍົກເລີກ `discovery` ຢ່າງສົມບູນ**, ຫຼຸດຜ່ອນຄວາມຊັບຊ້ອນຂອງ `@zealakit/core` ແລະ CLI ພ້ອມທັງປົດລັອກຄວາມສອດຄ່ອງລະຫວ່າງລະບົບນິເວດໄດ້ໄວຂຶ້ນ (Node, Go, Python).
2. **ຍົກລະດັບຄວາມສອດຄ່ອງຂອງໂຄງສ້າງໃຫ້ເປັນຄວາມສາມາດຫຼັກຂອງຜະລິດຕະພັນ** ຜ່ານ `zealakit check` `[NEW]`, `zealakit doctor` ທີ່ອັບເກຣດແລ້ວ ແລະ MCP `check` `[NEW]`.
3. **ສົ່ງມອບ Agent Skill ລະດັບໜຶ່ງສຳລັບຜູ້ໃຊ້** (`skills/zealakit/SKILL.md` `[NEW]`) ຄຽງຄູ່ກັບເຄື່ອງມື MCP ທີ່ເສີມຄວາມປອດໄພແລ້ວ ແລະ ສັນຍາ `--json` ທີ່ເປັນມາດຕະຖານ.
4. **ຮັກສາຄວາມສະດວກໃນການໃຊ້ CLI ດ້ວຍຕົນເອງສຳລັບມະນຸດ 100%** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), ທັງໝົດ 14 `templates/`, ທັງໝົດ 43 `recipes/` ແລະ ໂຄງຮ່າງ agent ທັງໝົດໃນໂປຣເຈັກທີ່ສ້າງຂຶ້ນ (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **ບໍລິບົດ:** ຖືກເອີ້ນໃຊ້ພາຍໃນໂຟລເດີວ່າງ ຫຼື ໂປຣເຈັກ Zealakit ທີ່ມີຢູ່ແລ້ວຜ່ານ `zealakit mcp` ຫຼື shell CLI (`--json`), ນຳທາງໂດຍ `skills/zealakit/SKILL.md` `[NEW]`.
- **ເສັ້ນທາງການໃຊ້ງານ:**
  1. **Inspect:** ອ່ານ `zealakit.json` (ຖ້າແກ້ໄຂໂປຣເຈັກທີ່ມີຢູ່) ຫຼື ສອບຖາມ `list_templates` / `list_recipes` (MCP) ຫຼື `zealakit info --json` (CLI) ເພື່ອລະບຸ template ID, recipe ID ທີ່ຖືກຕ້ອງ, ຄວາມບໍ່ເຂົ້າກັນ ແລະ ສາຍ `dependsOn`.
  2. **Plan (dry-run ແບບບັງຄັບ):** ແລ່ນ `plan` (MCP) ຫຼື `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` ແລະ ກວດສອບ `blockers`, `warnings`, `files`, `packageChanges` ແລະ `changes` (diff ຂອງ `conflict`).
  3. **Gate & Execute:** ດຳເນີນການຕໍ່ໄປຍັງ `create` (ພ້ອມ `confirm: true`) ຫຼື `add` (ພ້ອມ `dryRun: false`) ເມື່ອ `blockers` ວ່າງເປົ່າ ແລະ ເຈດຕະນາຂອງຜູ້ໃຊ້ໄດ້ຮັບການຢືນຢັນແລ້ວເທົ່ານັ້ນ. ບໍ່ເຄີຍສົ່ງ `--trust-external` ຫຼື `--overwrite-files` ໂດຍບໍ່ມີການອະນຸມັດຢ່າງຊັດເຈນຈາກຜູ້ໃຊ້.
  4. **Verify:** ແລ່ນ `check` (MCP) ຫຼື `zealakit check --json` (ບວກກັບ `outdated --json` ໃນໂປຣເຈັກທີ່ມີຢູ່) ເພື່ອກວດສອບໂຄງຮ່າງ, ເອກະສານ agent, symlink `.cursor`, ໄຟລ໌ recipe, ຄວາມສອດຄ່ອງຂອງ manifest ແລະ ຄີ `.env`.
  5. **Targeted Remediate:** ແລ່ນ `zealakit check --fix --json` (ຫຼື MCP `check` ພ້ອມ `fix: true`) ສຳລັບລາຍການທີ່ມີ `autoFixable: true`, ຫຼື ນຳໃຊ້ການແກ້ໄຂຕາມ `fixHint` ທີ່ `path`, ຈາກນັ້ນແລ່ນ `check --json` ອີກຄັ້ງ.
  6. **Stop:** ຢຸດຫຼັງຈາກວົງຈອນການແກ້ໄຂສູງສຸດ 2 ຄັ້ງ, ເມື່ອມີ `blockers` ທີ່ຍັງບໍ່ທັນແກ້ໄຂ, ເມື່ອ git tree ເປື້ອນບລັອກ `add`, ຫຼື ເມື່ອມີຂໍ້ຂັດແຍ່ງຂອງໄຟລ໌ທີ່ຜູ້ໃຊ້ແກ້ໄຂເຊິ່ງຕ້ອງການການຕັດສິນໃຈຈາກມະນຸດ.

### 2.2 Persona 2 — Human Developer

- **ບໍລິບົດ:** ແລ່ນ `zealakit` ແບບໂຕ້ຕອບໃນ terminal ຫຼື ຜ່ານ flag/script ຂອງ shell.
- **ເສັ້ນທາງການໃຊ້ງານ:**
  1. ແລ່ນ `zealakit create my-app` ແລະ ເຂົ້າສູ່ການເລືອກ template/recipe ດ້ວຍ `@clack/prompts` ໂດຍກົງ (ບໍ່ມີຕົວເລືອກໂໝດ Discovery).
  2. ຫຼື ແລ່ນຂັ້ນຕອນແບບກຳນົດແນ່ນອນດ້ວຍ flag: `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api`, ຫຼື recipe ພາຍນອກ (`-w ./local-recipe` / `-w github:org/repo`).
  3. ບຳລຸງຮັກສາໂປຣເຈັກຕາມການເວລາດ້ວຍ `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset` ແລະ `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **ບໍລິບົດ:** ກຳນົດມາດຕະຖານສະຖາປັດຕະຍະກຳ workspace ແບບ multi-repo ຫຼື multi-app, ທັກສະ AI agent ແລະ ຄວາມທັນສະໄໝຂອງ dependency ທົ່ວທັງທີມ.
- **ເສັ້ນທາງການໃຊ້ງານ:**
  1. ເພີ່ມ `zealakit check --strict --json` ໃນ pipeline ຂອງ CI/PR ເພື່ອໃຫ້ຄວາມຄາດເຄື່ອນໃນ `AGENTS.md`, `.agents/skills/*`, symlink `.cursor`, ໄຟລ໌ recipe ທີ່ຈຳເປັນ, script ຫຼື ຄີ `.env.example` ເຮັດໃຫ້ build ລົ້ມເຫຼວພ້ອມກັບການວິນິດໄສທີ່ປະຕິບັດໄດ້.
  2. ຂຽນ preset ທີ່ໃຊ້ຮ່ວມກັນຂອງບໍລິສັດ (`./zealakit.config.json`) ແລະ recipe ພາຍນອກແບບປະກາດ (`recipe.json` ທີ່ກວດສອບຜ່ານ `zealakit recipe validate`).
  3. ບຳລຸງຮັກສາ dependency ຂອງ kit ພາຍໃນໂດຍໃຊ້ `pnpm monitor` (`monitor/server.ts`) ແລະ ນຳໃຊ້ `zealakit/api` ໃນ portal ນັກພັດທະນາພາຍໃນ ຫຼື script ອັດຕະໂນມັດ.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **ຮັກສາໄວ້ 100%** | ທັງໝົດ 14 template (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) ແລະ ທັງໝົດ 43 recipe (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`). |
| **Generated Agent Scaffolding** | **ຮັກສາ ແລະ ເສີມຄວາມປອດໄພ** | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, symlink `.cursor -> .agents`, ການແຊກ `scaffold/agent-entry.md`, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`. |
| **4 Product Surfaces** | **ຮັກສາ ແລະ ອັບເກຣດ** | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`. |
| **3 Ecosystem Plugins** | **ຮັກສາ ແລະ ປັບໃຫ້ເທົ່າທຽມ** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`. |
| **Manual CLI Workflows** | **ຮັກສາໄວ້** | `create` (ໂຕ້ຕອບ, flag, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`. |
| **Structure Compliance Engine** | **ເພີ່ມ (`[NEW]`)** | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, ເຄື່ອງມື MCP `check`, ການວິນິດໄສທີ່ມີໂຄງສ້າງ `zealakit.project.check()`, `doctor` ທີ່ອັບເກຣດແລ້ວ. |
| **Consumer Agent Skill** | **ເພີ່ມ (`[NEW]`)** | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, ປ່ຽນຊື່ທັກສະຜູ້ດູແລ kit `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`. |
| **Security & Correctness Hardening** | **ອັບເກຣດ** | ປະຕູຄວາມໄວ້ວາງໃຈ recipe ພາຍນອກ, ການກວດສອບ archive/cache/Python/Go, ການຈຳກັດ path ຂອງ MCP & ການຕັດ schema, ການປ້ອງກັນ `install` ໃນ config, ການແຍກ registry adapter, ຕົວວິເຄາະ/ແກ້ໄຂ TOML ຂອງ Python, ຄວາມປອດໄພ & rollback ຂອງ `monitor/`, ຄວາມເທົ່າທຽມ CI/schema ຂອງ Python. |

### 3.2 Out-of-Scope / Non-Goals

- **ຊຸດຄຳຖາມເຈດຕະນາ ຫຼື ເຄື່ອງມືໃຫ້ຄະແນນ stack:** Zealakit ບໍ່ຖາມຄຳຖາມຜະລິດຕະພັນທີ່ບໍ່ແມ່ນສາຍເຕັກນິກ ຫຼື ຈັດອັນດັບ stack ດ້ວຍ heuristic ແບບຖ່ວງນ້ຳໜັກ.
- **ການສ້າງລະຫັດເຫດຜົນທຸລະກິດຂອງແອັບພລິເຄຊັນລະດັບ AST:** Recipe ນຳໃຊ້ overlay, ການລວມ manifest ແລະ ການປ່ຽນແປງໄຟລ໌ແບບກຳນົດແນ່ນອນ; Zealakit ບໍ່ສ້າງໂຄງຮ່າງ domain model, route ຫຼື CRUD handler ຈາກ schema.
- **Telemetry ທາງໄກ ຫຼື ການວິເຄາະເທິງຄລາວ:** ບໍ່ມີການສົ່ງຂໍ້ມູນການນຳໃຊ້, ຕົວຊີ້ວັດຄຳຕິຊົມ ຫຼື ເນື້ອໃນໂປຣເຈັກຜ່ານເຄືອຂ່າຍ.
- **ການ lint repo ທົ່ວໄປທີ່ບໍ່ແມ່ນຂອງ Zealakit:** `zealakit check` ກວດສອບ repository ທີ່ຄວບຄຸມໂດຍ `zealakit.json` (v1) ຫຼື `zealakit-stack.json` (v2); ສຳລັບໂຟລເດີທີ່ບໍ່ມີ manifest, ມັນລາຍງານ `isZealakitProject: false` ຢ່າງສະອາດ (ໃນຂະນະທີ່ `zealakit doctor` ຍັງຄົງລາຍງານສຸຂະພາບ runtime Node/Go/Python ໃນເຄື່ອງ).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | AI agent ເລືອກ template/recipe ໂດຍກົງ; ລຶບ ~5.3k LOC & ການຜູກມັດ profile ຕອນເລີ່ມຕົ້ນ. | `zealakit info --json` / `zealakit/api` `metadata.*` + ການໃຫ້ເຫດຜົນຂອງ agent ທີ່ນຳທາງໂດຍ `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants | 18 ໄຟລ໌ຄ່າຄົງທີ່ໃນ `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | ຖືກໃຊ້ໂດຍຊຸດຄຳຖາມ Discovery, ການໃຫ້ຄະແນນ ແລະ ຕົວກອງ Discovery ຂອງ `info` ເທົ່ານັ້ນ. | ຄ່າຄົງທີ່ທີ່ຮັກສາໄວ້: `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`. |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` ໃນ `create`/`info`, `zealakit discovery` | `create` ແບບໂຕ້ຕອບເຂົ້າສູ່ prompt ເລືອກ template/recipe ດ້ວຍຕົນເອງໂດຍກົງ; ບໍ່ຈຳເປັນຕ້ອງມີບ່ອນເກັບຄຳຕິຊົມ CLI ອີກຕໍ່ໄປ. | `zealakit create` (ໂຕ້ຕອບ/flag) ແລະ `zealakit create --dry-run --json`. |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | ຖ້າບໍ່ມີ `profiles/`, `capabilities` ແລະ `projectTypes` ຈະບໍ່ມີແຫຼ່ງຄວາມຈິງ; ເພີ່ມ `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`. |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | ລຶບ API ການແນະນຳແບບ stateful/stateless ທີ່ຊ້ຳຊ້ອນ; ຮັກສາ `ScaffoldValidationError` & `ScaffoldCommitError`. | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`. |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 ໄຟລ໌ unit test | ເອກະສານສັນຍາທີ່ຕາຍແລ້ວເມື່ອ Discovery ຖືກລຶບອອກ. | `schema/check.schema.json` `[NEW]` ແລະ ອັບເດດ `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md`. |

> **ໝາຍເຫດການຮັກສາໄວ້ຢ່າງຊັດເຈນ:** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, ການຄົ້ນພົບ manifest ຂອງ `monitor/` (`discoverManifests`) ແລະ ຄຳແນະນຳ UI ຂອງ prompt ດ້ວຍຕົນເອງ (`hint: "Recommended"` ໃນ `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) **ບໍ່** ແມ່ນສ່ວນໜຶ່ງຂອງ Project Discovery ແລະ ຍັງຄົງຢູ່ຄືເກົ່າ.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — `create` ດ້ວຍຕົນເອງໂດຍກົງ ແລະ ອີງໃສ່ flag:**
  - `zealakit create` ໃນໂໝດໂຕ້ຕອບຈະດຳເນີນການຕໍ່ໄປຍັງການເລືອກ template/recipe ດ້ວຍ `@clack/prompts` ໂດຍກົງ ໂດຍບໍ່ມີຕົວເລືອກໂໝດ Discovery.
  - ໂໝດບໍ່ໂຕ້ຕອບຮອງຮັບ `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json` ແລະ `-y/--yes`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ການແລ່ນ `zealakit create --discover` ຈະອອກດ້ວຍ `ExitCode.USAGE` (`2`) ທີ່ຊີ້ໄປຍັງ `zealakit create`; ການທົດສອບ unit, scaffold ແລະ ສັນຍາ `create --json` ທີ່ບໍ່ກ່ຽວກັບ discovery ທັງໝົດຜ່ານ.

- **FR-02 (`P0`) — `add` ແບບເພີ່ມເຕີມ ແລະ ການສ້າງໂຄງຮ່າງ `stack` ຫຼາຍແອັບ:**
  - `zealakit add <recipes...>` ຄຳນວນ diff ທຽບກັບ baseline ທີ່ສະອາດ + stage ເປົ້າໝາຍ, ຮັກສາໄຟລ໌ທີ່ຜູ້ໃຊ້ແກ້ໄຂໄວ້ໂດຍຄ່າເລີ່ມຕົ້ນ (ສົ່ງອອກ unified diff), ຮອງຮັບ `--overwrite-files` (ພ້ອມສຳຮອງຂໍ້ມູນ), `--dry-run`, `--json`, `--force` (ສຳລັບ git tree ທີ່ເປື້ອນ) ແລະ `--app <name>` ສຳລັບ workspace ແບບ stack.
  - `zealakit create <name> --stack <spec>` ສ້າງ workspace ຫຼາຍແອັບທີ່ມີ `zealakit.json` ຮາກ (`schemaVersion: 2`).
  - _ເງື່ອນໄຂການຍອມຮັບ:_ `create --stack ... --json` ສືບທອດຄ່າເລີ່ມຕົ້ນຂອງ config ທີ່ແກ້ໄຂແລ້ວ ແລະ `yes: true`, ຂຽນ JSON ທີ່ຖືກຕ້ອງຕາມ `schema/stack-result.schema.json`; `applyAddPlan` ຫໍ່ການກູ້ຄືນ rollback ໃນ `try/catch` ເພື່ອໃຫ້ຄວາມລົ້ມເຫຼວຂອງການກູ້ຄືນບາງສ່ວນບໍ່ປິດບັງຂໍ້ຜິດພາດຕົ້ນສະບັບ.

- **FR-03 (`P1`) — ຂັ້ນຕອນ `preset` ແບບແບ່ງຊັ້ນ ແລະ `recipe` ພາຍນອກ:**
  - `zealakit preset list/save/remove` ຮອງຮັບ config ແບບແບ່ງຊັ້ນລະຫວ່າງ user config (`$XDG_CONFIG_HOME/zealakit/config.json`) ແລະ `./zealakit.config.json`.
  - `zealakit recipe init` ຮອງຮັບ `--ecosystem <node|go|python>` (ປະຕິເສດຄ່າທີ່ບໍ່ຖືກຕ້ອງແທນທີ່ຈະກັບໄປເປັນ `node` ແບບງຽບໆ), ແລະ `zealakit recipe validate` ກວດສອບ `recipe.json` ຕາມກົດລະບຽບຂອງ Node, Go ແລະ Python.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ `readConfigFile` ແຍກຄວາມແຕກຕ່າງລະຫວ່າງຂໍ້ຜິດພາດສິດຂອງລະບົບໄຟລ໌ (`EPERM`/`EACCES`) ກັບ JSON ທີ່ບໍ່ຖືກຕ້ອງ; `removePreset` ລຶບ `presets.json` ເກົ່າຫຼັງຈາກ `writeUserPresets` ສຳເລັດແລ້ວເທົ່ານັ້ນ; ຍອມຮັບທັງ `defaults.packageManager` ແລະ `defaults.pm`.

- **FR-04 (`P1`) — Metadata ລາຍການທີ່ປັບໃຫ້ກະທັດຮັດ (`info` v5):**
  - `zealakit info` / `getInfo()` ສົ່ງຄືນລະບົບນິເວດ, scope, UI framework, ໝວດໝູ່ recipe, template, recipe ແລະ ກົດລະບຽບຄວາມເຂົ້າກັນໄດ້ພາຍໃຕ້ `INFO_SCHEMA_VERSION = 5`, ໂດຍຍົກເວັ້ນ Discovery profile, `projectTypes` ແລະ `capabilities`.
  - `getInfo()` ເກັບ cache `checkRecipeCompatibility` ຕໍ່ການເອີ້ນໃຊ້ ແທນທີ່ຈະເຮັດຊ້ຳການກວາດລະບົບໄຟລ໌ແບບ synchronous `O(T × R)` 3×.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ `zealakit info --json` ກວດສອບຜ່ານຢ່າງສະອາດຕາມ `schema/info.schema.json` ທີ່ອັບເດດແລ້ວ; `zealakit info --discover`, `--project-type` ແລະ `--capability` ລົ້ມເຫຼວຢ່າງສະອາດດ້ວຍ `ExitCode.USAGE` (`2`).

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — ຄວາມສົມບູນຂອງລາຍການ Template & Recipe:**
  - ທັງໝົດ 14 template (`node`, `go`, `python`), 43 recipe, `overlays/<overlayId>/`, ການພັບ `srcDir` (ເຊັ່ນ `app/` ຂອງ Nuxt) ແລະ `scripts/sync-shared-skills.ts` (`repo-docs`) ເຮັດວຽກຄືກັນທຸກປະການຫຼັງຈາກລຶບ Discovery.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ `pnpm check:skills` ຜ່ານ; `inventory.ts`, `copy.ts` ແລະ ການກວດສອບໂຄງສ້າງໃຊ້ກົດລະບຽບດຽວທີ່ສອດຄ່ອງກັນສຳລັບ `_gitignore` (ຮາກ ແລະ ຊ້ອນກັນ) ແລະ `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — ເອກະສານ Agent & ເຄື່ອງມືແປງທີ່ເຊື່ອຖືໄດ້:**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) ຈັດການການຂຶ້ນແຖວໃໝ່ CRLF ແລະ ຮູບແບບ `$` (`$&`, `$$`, `$1`) ພາຍໃນ `agent-entry.md` ໂດຍບໍ່ເສຍຫາຍ ຫຼື ຕົກຫຼົ່ນແບບງຽບໆ.
  - `stringifyJsonDocument` ສົ່ງອອກ JSON ທີ່ຖືກຕ້ອງເມື່ອ object ຫຼື array ມີ `undefined`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ Unit test ກວດສອບການແຊກ `AGENTS.md` ແບບ CRLF, ການຮັກສາຕົວອັກສອນ `$&`/`$1` ໃນ `agent-entry.md` ແລະ ຜົນໄດ້ຮັບ JSON ທີ່ຖືກຕ້ອງສຳລັບຄຸນສົມບັດ/ອົງປະກອບ `undefined`.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — ເຄື່ອງມືກວດສອບໂຄງສ້າງ ແລະ ຄວາມສອດຄ່ອງແບບກຳນົດແນ່ນອນ (`zealakit check` `[NEW]`):**
  - ສະໜອງຄຳສັ່ງ CLI `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) ແລະ ເຄື່ອງມືຫຼັກ (`packages/core/src/project/check.ts` `[NEW]`, ເປີດໃຊ້ຜ່ານ `zealakit.project.check()`).
  - ປະເມີນຄວາມສອດຄ່ອງຈາກ `zealakit.json` (v1) ຫຼື `zealakit-stack.json` (v2) ບວກກັບ metadata ຂອງ template/recipe ໃນຫ້າໝວດໝູ່:
    1. **`manifest`:** ຄວາມຖືກຕ້ອງຂອງ `zealakit.json` / `zealakit-stack.json`, template/recipe ID ທີ່ຮູ້ຈັກ, ຄວາມທັນສະໄໝຂອງເວີຊັນ kit, ການປັກໝຸດ SHA ຂອງ recipe ພາຍນອກ.
    2. **`layout`:** ການບໍ່ມີໂຟລເດີ meta ຂອງ kit ທີ່ຮົ່ວໄຫຼ (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), ຄວາມສອດຄ່ອງຂອງການພັບ `srcDir` (ບໍ່ມີ `src/` ທີ່ເຫຼືອໃນ `nuxt`), ການມີຢູ່ຂອງໄຟລ໌ template/recipe (ປັບ `_gitignore` → `.gitignore` ໃຫ້ເປັນມາດຕະຖານ), ບໍ່ມີ symlink ທີ່ອອກນອກ realpath ຂອງໂປຣເຈັກ ແລະ `StructureRuleSet` ແບບປະກາດທາງເລືອກໃດໆທີ່ປະກາດໄວ້ໃນ template/recipe.
    3. **`agent-skills`:** ຄວາມຖືກຕ້ອງຂອງໂຟລເດີ `.agents/`, symlink ທຽບຖານ `.cursor` ທີ່ຊີ້ໄປຍັງ `.agents` ພາຍໃນຮາກຢ່າງກົງໄປກົງມາ, ການມີຢູ່ຂອງ `AGENTS.md`/`CLAUDE.md`, ການມີຢູ່ຂອງເນື້ອໃນ `scaffold/agent-entry.md` ຂອງທຸກ recipe ທີ່ນຳໃຊ້ພາຍໃນ `AGENTS.md`/`CLAUDE.md`, ການມີຢູ່ຂອງ `.agents/skills/<name>/SKILL.md` ຂອງທຸກ template/recipe ແລະ profile `repo-docs` + `scripts/check-docs.mjs` ເມື່ອນຳໃຊ້ `docs`/`docs-go`/`docs-python`.
    4. **`dependencies`:** ການມີຢູ່ຂອງໄຟລ໌ manifest (`package.json`, `go.mod`, `pyproject.toml`), package/module ແລະ script ທີ່ປະກາດໄວ້ຕາມທີ່ recipe ທີ່ນຳໃຊ້ຕ້ອງການ ແລະ ສະຖານະການຕິດຕັ້ງ (`node_modules`, `go.sum`, `.venv`).
    5. **`env`:** ການມີຢູ່ຂອງ `.env.example` (ເມື່ອ recipe ສ້າງພາກສ່ວນ env), ການກວດສອບການມີຢູ່ຂອງ `.env` ແລະ ຄວາມກົງກັນຂອງຄີລະຫວ່າງ `.env.example` ແລະ `.env`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ແລ່ນແບບອ່ານຢ່າງດຽວ ແລະ ອອບລາຍພາຍໃນ < 200ms ໃນໂປຣເຈັກທົ່ວໄປໂດຍບໍ່ຕ້ອງສ້າງສຳເນົາຊົ່ວຄາວ; ບໍ່ເຄີຍໂຍນຂໍ້ຜິດພາດເມື່ອພົບໄຟລ໌ທີ່ອ່ານບໍ່ໄດ້ ຫຼື manifest ທີ່ຜິດຮູບແບບ; ຮອງຮັບ stack workspace (`--app <name>` ຫຼື ສະມາຊິກທັງໝົດ).

- **FR-08 (`P0`) — ສັນຍາ JSON `StructureDiagnostic` ທີ່ປະຕິບັດໄດ້ & ໂໝດ `--strict`:**
  - `zealakit check --json` ສົ່ງອອກຊອງຈົດໝາຍທີ່ກວດສອບ schema ແລ້ວ (`schema/check.schema.json` `[NEW]`) ປະກອບດ້ວຍ `summary` (`errors`, `warnings`, `info`, `autoFixable`) ແລະ `diagnostics: StructureDiagnostic[]`, ເຊິ່ງແຕ່ລະລາຍການປະກອບມີ `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint` ແລະ `autoFixable`.
  - ລະຫັດອອກ: `0` ເມື່ອບໍ່ມີການວິນິດໄສ `error` (ແລະ ບໍ່ມີການວິນິດໄສ `warn` ພາຍໃຕ້ `--strict`); `3` ເມື່ອມີ `error` ໃດໜຶ່ງ (ຫຼື ມີ `warn` ໃດໜຶ່ງພາຍໃຕ້ `--strict`); `2` ສຳລັບຂໍ້ຜິດພາດການໃຊ້ງານ; `1` ສຳລັບຄວາມລົ້ມເຫຼວພາຍໃນ.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ກວດສອບທຽບກັບ `schema/check.schema.json` `[NEW]` ສຳລັບ fixture ຂອງ Node, Go, Python ແລະ stack ໃນ `contract-schemas.test.ts`.

- **FR-09 (`P1`) — ການແກ້ໄຂໂຄງສ້າງອັດຕະໂນມັດທີ່ປອດໄພ (`--fix`):**
  - `zealakit check --fix` ສ້ອມແປງສະເພາະຂໍ້ບົກພ່ອງດ້ານໂຄງສ້າງທີ່ມີ `autoFixable: true`: ການສ້າງ symlink `.cursor -> .agents` ຄືນໃໝ່, ການແຊກພາກສ່ວນ `agent-entry.md` ທີ່ຂາດຫາຍໄປຄືນໃສ່ `AGENTS.md`/`CLAUDE.md`, ການກູ້ຄືນໄຟລ໌ `.agents/skills/*` ທີ່ຂາດຫາຍໄປຈາກ kit ແລະ ການສຳເນົາ `scripts/check-docs.mjs` ທີ່ຂາດຫາຍໄປ.
  - `--fix` ບໍ່ເຄີຍຂຽນທັບລະຫັດແຫຼ່ງຂອງຜູ້ໃຊ້, `.env` ຫຼື `package.json`/`go.mod`/`pyproject.toml`, ແລະ ປະຕິເສດ git tree ທີ່ເປື້ອນເວັ້ນເສຍແຕ່ຈະສົ່ງ `--force`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ສົ່ງຄືນ `appliedFixes` ໃນຜົນໄດ້ຮັບ JSON ແລະ ປະເມີນການວິນິດໄສຄືນໃໝ່ຢ່າງສະອາດຫຼັງຈາກນຳໃຊ້ການແກ້ໄຂ.

- **FR-10 (`P1`) — `zealakit doctor` ທີ່ອັບເກຣດແລ້ວ:**
  - ລວມເອົາການກວດສອບ runtime/toolchain ຢ່າງຄົບຖ້ວນ (ແກ້ໄຂການກວດສອບ semver minor/patch ຂອງ Node ໃນ `apps/cli/src/doctor.ts:55-64`, `detectGoEnvironment` ຂອງ Go ແລະ `detectPythonEnvironment` ທີ່ອັບເກຣດແລ້ວຂອງ Python) ເຂົ້າກັບລາຍງານຄວາມສອດຄ່ອງຂອງໂຄງສ້າງໃໝ່ (ການວິນິດໄສ `project` / `stack`).
  - _ເງື່ອນໄຂການຍອມຮັບ:_ `schema/doctor.schema.json` ສ້າງແບບຈຳລອງ `python`, `stack` ແລະ ການວິນິດໄສຄວາມສອດຄ່ອງຂອງໂປຣເຈັກຢ່າງຖືກຕ້ອງ; `doctor --json` ຜ່ານການກວດສອບ schema ໃນທັງ 3 ລະບົບນິເວດ.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Zealakit Agent Skill ສຳລັບຜູ້ໃຊ້ (`skills/zealakit/SKILL.md` `[NEW]`):**
  - ປ່ຽນຊື່ທັກສະຜູ້ດູແລທີ່ມີຢູ່ `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` ເພື່ອກຳຈັດຄວາມສັບສົນດ້ານຊື່/ຈຸດປະສົງ.
  - ສ້າງທັກສະສຳລັບຜູ້ໃຊ້ `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`, ຈັດສົ່ງພາຍໃນ npm package `zealakit` ທີ່ເຜີຍແຜ່ (`"skills"` ໃນ `package.json:files`), ເພື່ອບັນທຶກວົງຈອນການດຳເນີນງານຂອງ agent: ຂັ້ນຕອນທີ 0 ການກວດສອບ ແລະ ອັບເກຣດເວີຊັນກ່ອນເລີ່ມ → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → ເງື່ອນໄຂການຢຸດ.
  - ສະໜອງ `zealakit skill install [--dir <path>]` `[NEW]` (ແລະ ຕິດຕັ້ງເຂົ້າໄປໃນ `.agents/skills/zealakit/` ເປັນທາງເລືອກໃນລະຫວ່າງ scaffold/check) ເພື່ອໃຫ້ໂປຣເຈັກ ແລະ agent harness ສາມາດຕິດຕັ້ງ/ຊິງຄ໌ທັກສະໃນເຄື່ອງໄດ້.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ທັກສະຜ່ານການກວດສອບຮູບແບບ/ລິ້ງຂອງ `repo-docs`; agent ທີ່ປະຕິບັດຕາມຄຳແນະນຳຂອງ `SKILL.md` ພຽງຢ່າງດຽວສາມາດເຮັດວົງຈອນ `plan` → `create` → `add` → `check` ສຳເລັດໂດຍໃຊ້ flag ແລະ ຊື່ເຄື່ອງມື MCP ທີ່ຖືກຕ້ອງ.

- **FR-12 (`P0`) — ເຊີບເວີ MCP ທີ່ເສີມຄວາມປອດໄພ (`apps/mcp/src/server.ts`):**
  - ເປີດໃຊ້ 8 ເຄື່ອງມື: `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (`recommend` ແລະ `list_templates.discovery` ຖືກລຶບອອກ).
  - ບັງຄັບໃຊ້ `resolveInsideRoot` ໃນ**ທຸກ**ເຄື່ອງມືທີ່ມີ path ລວມທັງ `plan` (ປ້ອງກັນການສຳຫຼວດການມີຢູ່ຂອງ `../../etc`), ແກ້ໄຂຂໍ້ຜິດພາດ `rel.startsWith("..")` (`..foo`), ຕັດຄຸນສົມບັດ input ທີ່ບໍ່ໄດ້ປະກາດໃນ `validateInputSchema`, ກວດສອບຊອງ JSON-RPC 2.0 & `id`, ກູ້ຄືນຈາກການຂຽນທີ່ຖືກປະຕິເສດໃນ `queue` ຄຳຮ້ອງຂໍ ແລະ ຈັດການຂໍ້ຜິດພາດ `input`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ `tests/unit/mcp.test.ts` ກວດສອບທັງ 8 ເຄື່ອງມື, ການປະຕິເສດການຂ້າມ path ຂອງ `plan`, ການຍອມຮັບ `..foo`, ການຕັດຄີເກີນ ແລະ ການປະຕິບັດເຄື່ອງມື `check`.

- **FR-13 (`P1`) — ຊອງ CLI `--json` ທີ່ເປັນມາດຕະຖານ:**
  - ທຸກຄຳສັ່ງທີ່ຮອງຮັບ `--json` (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`) ສົ່ງອອກ JSON ທີ່ຖືກຕ້ອງໃນ `stdout` ສຳລັບທັງສະຖານະສຳເລັດ ແລະ ຜິດພາດ, ໂດຍບໍ່ມີການຮົ່ວໄຫຼຂອງຂໍ້ຄວາມທຳມະດາໃນ `stderr` ເມື່ອສົ່ງ `--json`.
  - ຊອງຂໍ້ຜິດພາດຖືກກຳນົດເປັນມາດຕະຖານໃນ `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (ໂດຍ `info --json` ຮັກສາ `{ schemaVersion, command, filters, data }` ເມື່ອສຳເລັດ ແລະ ໃຊ້ຊອງຂໍ້ຜິດພາດເມື່ອເກີດຂໍ້ຜິດພາດການໃຊ້ງານ).
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ທຸກຄວາມລົ້ມເຫຼວຂອງການໃຊ້ງານ/ການກວດສອບໃນໄລຍະຕົ້ນໃນໂໝດ `--json` ໃນທຸກຄຳສັ່ງຈະສ້າງ JSON ທີ່ວິເຄາະໄດ້ໃນ `stdout` ກົງກັບ schema ຂອງມັນ ແລະ `stderr` ວ່າງເປົ່າ.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — ປະຕູຄວາມໄວ້ວາງໃຈ Recipe ພາຍນອກ & ການເສີມຄວາມປອດໄພ Archive:**
  - ໃນ `create`, `add`, `outdated`, `doctor` ແລະ `check`, ວິເຄາະ spec ພາຍນອກ ແລະ ກວດສອບ cache ໃນເຄື່ອງ **ກ່ອນ** ດຳເນີນການດຶງຂໍ້ມູນຜ່ານເຄືອຂ່າຍ ຫຼື ແຕກໄຟລ໌ `tar` ໃດໆ; ຕ້ອງການ `--trust-external` (ບໍ່ໂຕ້ຕອບ) ຫຼື prompt ໂຕ້ຕອບ (`initialValue: false` ໃນທັງ `create` ແລະ `add`) ກ່ອນ. ເພີ່ມ `--trust-external` ໃສ່ `outdated` ແລະ `check`.
  - ປະຕິເສດ `.` ແລະ `..` ໃນ `GITHUB_NAME`, stream ໄບຕ໌ archive ພ້ອມການຍົກເລີກແບບບັງຄັບທີ່ `maxArchiveBytes` (ປ້ອງກັນ OOM ເມື່ອບໍ່ມີ `content-length`), ປະຕິເສດໄຟລ໌ພິເສດຂອງ tar (`p`, `b`, `c`, `s`) ແລະ ຊື່ໄຟລ໌ທີ່ມີການຂຶ້ນແຖວໃໝ່, ສົ່ງ `--no-same-permissions --no-same-owner` ໄປຫາ `tar -xzf`, ແກ້ໄຂການ push recipe ທີ່ຊ້ຳກັນ & ການຂຽນທັບ ID ຊ້ຳໃນ `apps/cli/src/external.ts`, ຮັບຮູ້ path ຂອງ Windows ໃນ `isExternalRecipeSpec` ແລະ ເພີ່ມການກວດສອບ PEP 508 URL/VCS & ຄຳສັ່ງ `go.mod` ສຳລັບ recipe Python/Go ພາຍນອກໃນ `packages/core/src/recipes/data.ts`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ການທົດສອບຄວາມປອດໄພຢືນຢັນວ່າບໍ່ມີການເອີ້ນເຄືອຂ່າຍ ແລະ ບໍ່ມີການເອີ້ນ `tar` ເມື່ອການຢືນຢັນພາຍນອກຖືກປະຕິເສດ ຫຼື ຂາດ `--trust-external`.

- **FR-15 (`P0`) — ການປ້ອງກັນ `install` ໃນ Config ໂປຣເຈັກທີ່ບໍ່ໜ້າເຊື່ອຖື:**
  - `defaults.install: true` / `defaults.git: true` ໃນ `./zealakit.config.json` (ຫຼື `install: true` ຂອງ preset ລະດັບໂປຣເຈັກ) ບໍ່ເຄີຍກະຕຸ້ນການຕິດຕັ້ງ package ຫຼື git init ໃນການແລ່ນແບບບໍ່ໂຕ້ຕອບ (ລວມທັງ `create app -w oxc` ຫຼື `create app --preset p` ໂດຍບໍ່ມີ `-y`) ເວັ້ນເສຍແຕ່ຈະຖືກຮ້ອງຂໍຢ່າງຊັດເຈນຜ່ານ CLI `--install`/`--git`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ ການທົດສອບຢືນຢັນວ່າ `zealakit create app -w oxc` ໃນໂຟລເດີທີ່ມີ `./zealakit.config.json` ທີ່ເປັນອັນຕະລາຍ (`{"defaults":{"install":true}}`) ບໍ່ແລ່ນ `npm/pnpm install`.

- **FR-16 (`P0`) — ການແຍກ Registry & Adapter + ຄວາມປອດໄພຂອງ Symlink:**
  - ຍ້າຍ `adapters` (ແລະ `detectors`) ຈາກ module-global `Map` ໃນ `packages/core/src/scaffold/manifest.ts` ເຂົ້າໄປໃນ `Registry`, ແຍກຜ່ານ `AsyncLocalStorage` ແລະ ລຶບລ້າງໂດຍ `clearRegistry()`; ອັບເດດ JSDoc ຂອງ `ZealakitOptions.ecosystems` ໃຫ້ກົງກັນ.
  - ກັ່ນຕອງ `withDefaultRecipes(scope, recipeIds, ecosystem)` ຕາມ `ecosystem`.
  - ກວດສອບການມີຢູ່ຂອງ template ກ່ອນແກ້ໄຂ adapter ໃນ `plan.ts` ແລະ `validation/index.ts`; ຈັດການ dangling symlink ໃນ `commit.ts` ແລະ `targetDir` ທີ່ເປັນໄຟລ໌ທຳມະດາໃນ `target-dir.ts` (`ENOTDIR`); ແກ້ໄຂການປຽບທຽບ `/var` → `/private/var` ຂອງ macOS ໃນ `assertStagingRealPath`; ກວດສອບ symlink ກ່ອນ `mkdirSync` ແລະ ກ່ອນຂຽນທັບໄຟລ໌ທີ່ມີຢູ່ໃນ `writeStagedFile` ທີ່ໃຊ້ຮ່ວມກັນ, `mergeGoSum`, `copyDocsChecker` ແລະ ຫຼັງຈາກແຕ່ລະ `copyRecipe`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ Instance `createZealakit({ ecosystems: [goEcosystem] })` ແລະ `createZealakit({ ecosystems: [nodeEcosystem] })` ທີ່ແລ່ນພ້ອມກັນ/ຕາມລຳດັບ ບໍ່ເຄີຍແບ່ງປັນ adapter ຫຼື ຮົ່ວໄຫຼ recipe ເລີ່ມຕົ້ນຂ້າມລະບົບນິເວດ.

- **FR-17 (`P0`/`P1`) — ຄວາມເທົ່າທຽມຂອງລະບົບນິເວດ Python & Go:**
  - **Python (`P0`):** ແກ້ໄຂ `packages/ecosystem-python/src/toml.ts` ເພື່ອໃຫ້ວົງເລັບປິດ `]` ໃນແຖວບໍ່ເຄີຍລຶບຄີ `[project]` ທີ່ຕາມມາ, ຄຳເຫັນ `#` ບໍ່ເຄີຍຖືກຍົກເລີກຄຳເຫັນເປັນ dep ທີ່ໃຊ້ງານ, ຮັກສາ `[project] # comment` ແລະ CRLF ໄວ້, ສະຕຣິງວົງຢືມດ່ຽວເຮັດວຽກໄດ້, ແລະ PEP 508 extras + ການປັບຕົວພິມໃຫຍ່/ນ້ອຍໄດ້ຮັບການເຄົາລົບໃນ `recipeRequirements`.
  - **Go (`P1`):** ຈັດຕັ້ງປະຕິບັດ `goManifestAdapter.planMerges()` ເທິງ `recipe.manifest.goModules` ພ້ອມການກວດຈັບຂໍ້ຂັດແຍ່ງ; ກວດສອບ `goModules` ແລະ ເອກະສານ agent ໃນ `validateGoOutput`; ແກ້ໄຂ `GO_VERSION_RE` & `extractGoVersionLabel` ສຳລັບ Go prerelease (`go1.24rc1`); ແກ້ໄຂການກວດສອບຈຸດໃນສ່ວນທຳອິດຂອງ `modulePathForProject`; ເພີ່ມການຮອງຮັບ `redis` ໃນ `docker-go.ts`; ແກ້ໄຂ spawn `EINVAL` ຂອງ `.cmd`/`.bat` ໃນ Windows ແລະ ການຄ້າງ timeout pipe ຂອງ grandchild process ຜ່ານຕົວແລ່ນ `@zealakit/core/ecosystem` ທີ່ໃຊ້ຮ່ວມກັນ.
  - **ຄວາມເທົ່າທຽມ (`P1`):** ຊິງຄ໌ `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json` ແລະ `schema/create-result.schema.json` ທົ່ວທັງ 3 ລະບົບນິເວດ; ເພີ່ມການຄອບຄຸມ Python ໃນ `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`) ແລະ `publish.yml`.

- **FR-18 (`P1`) — ຄວາມປອດໄພ & ຄວາມໜ້າເຊື່ອຖືຂອງ Local Dependency Monitor:**
  - ຕ້ອງການ `isAllowedMutationRequest` ໃນ `POST /api/refresh`; ກວດສອບຊື່ npm package ແລະ ຈຳກັດຂອບເຂດ `registryCache` ໃນ `GET /api/versions`; ຄຳນວນ `latestPatch`/`latestMinor` ຕໍ່ເວີຊັນ `declared` ຂອງ manifest ແທນທີ່ຈະ cache ຜົນໄດ້ຮັບຂອງ manifest ທຳອິດ; ສຳຮອງ ແລະ rollback ໄຟລ໌ `.ts` ຂອງ recipe ທີ່ແກ້ໄຂໃນການອັບເດດຈຳນວນຫຼາຍໂດຍບໍ່ໝາຍວ່າ `lockfileSynced: true`; ເພີ່ມ mutation concurrency lock; ສົ່ງຄືນ HTTP `400`/`413` ສຳລັບ input ທີ່ບໍ່ຖືກຕ້ອງ; ເພີ່ມ timeout ແລະ ຂີດຈຳກັດການເຮັດວຽກພ້ອມກັນໃຫ້ກັບການດຶງຂໍ້ມູນ registry; ປັກໝຸດ Pico CSS ດ້ວຍ SRI + CSP; ອັບເດດ AI prompt `Biome` ທີ່ເກົ່າແລ້ວເປັນ `Oxlint + Oxfmt` ແລະ ເພີ່ມ `@zealakit/ecosystem-python`.
  - _ເງື່ອນໄຂການຍອມຮັບ:_ Unit/integration test ຂອງ Monitor ຢືນຢັນການປະຕິເສດ CSRF ໃນ `/api/refresh`, ການ rollback ໄຟລ໌ `.ts` ຂອງ recipe ເມື່ອການອັບເດດຈຳນວນຫຼາຍລົ້ມເຫຼວ ແລະ ເປົ້າໝາຍ patch/minor ທີ່ຖືກຕ້ອງຕໍ່ manifest.

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | `plan`, `check` ແລະ `materialize` ສ້າງຜົນໄດ້ຮັບທີ່ຄືກັນທຸກປະການສຳລັບ input ແລະ ສະຖານະດິສກ໌ທີ່ຄືກັນ. | ການທົດສອບ Snapshot & ສັນຍາ (`plan.test.ts`, `project-check.test.ts` `[NEW]`). |
| **NFR-02** | **Offline-First & Fail-Closed** | ບໍ່ມີການເອີ້ນເຄືອຂ່າຍ ຫຼື ການຕິດຕັ້ງ subprocess ພາຍນອກເກີດຂຶ້ນໃນລະຫວ່າງ `plan`, `check`, `info`, ຫຼື `create`/`add`/`outdated`/`doctor` ທີ່ມີການປ້ອງກັນໂດຍບໍ່ມີ flag ການຍິນຍອມຢ່າງຊັດເຈນ. | ການທົດສອບ sandbox ບລັອກເຄືອຂ່າຍ + unit test ຂອງ trust-gate. |
| **NFR-03** | **Performance** | `zealakit check` ສຳເລັດພາຍໃນ < 200ms ໃນໂປຣເຈັກທີ່ສ້າງຂຶ້ນທົ່ວໄປ (ບໍ່ມີການ stage ຊົ່ວຄາວ); `getInfo()` cache ຄວາມເຂົ້າກັນໄດ້ຂອງ recipe ໜຶ່ງຄັ້ງຕໍ່ການເອີ້ນ (ກຳຈັດການກວາດ FS ແບບ sync `O(T × R)` 3×). | ການຢືນຢັນ Benchmark / ເວລາໃນຊຸດ unit. |
| **NFR-04** | **Contract Stability** | Snapshot ຂອງ CLI `--help`, JSON Schema (`schema/*.schema.json`), ລະຫັດອອກ (`0/1/2/3`), `zealakit.json` v1/v2 ແລະ export ຂອງ `@zealakit/core` + `zealakit/api` ທັງໝົດຖືກລັອກໂດຍການທົດສອບສັນຍາ. | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform** | ຮອງຮັບເຕັມຮູບແບບສຳລັບ macOS (ລວມທັງ realpath `/var` → `/private/var`), Linux ແລະ Windows (shim `.cmd`/`.bat`, `PATH` ທີ່ມີວົງຢືມ, ຊື່ອຸປະກອນສະຫງວນ `con`/`nul`/`com1`…, ການຮັກສາ CRLF, path ພາຍນອກແບບ backslash, ຄຳແນະນຳຂໍ້ຜິດພາດ symlink ໃນ Developer Mode). | Unit test ຂອງ path & executable ຂ້າມແພລດຟອມ + CI matrix. |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`, ESM ເທົ່ານັ້ນ, `oxlint --deny-warnings`, `oxfmt --check`, `type` alias (ບໍ່ມີ `interface`). Tarball ທີ່ເຜີຍແຜ່ແກ້ໄຂຄວາມບໍ່ກົງກັນຂອງ `types` ຮາກ, ລວມເອົາ `skills/` + `schema/` ແລະ ຕັດ `dist/*.map` ທີ່ໃຫຍ່ເກີນໄປ (> 1.72 MB). | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`. |
| **NFR-07** | **Test Hermeticity** | CLI unit test ແລ່ນດ້ວຍ `HOME` ແລະ `XDG_CONFIG_HOME` ຊົ່ວຄາວທີ່ແຍກອອກ ແລະ ບໍ່ເຄີຍອ່ານ ຫຼື ອີງໃສ່ `~/.config/zealakit/config.json` ຂອງນັກພັດທະນາ. | ຊຸດ unit ຜ່ານຄືກັນທຸກປະການກັບ `HOME` / `XDG_CONFIG_HOME` ທີ່ສະອາດ ຫຼື ກຳນົດເອງ. |

---

## 6. Success Metrics & Release Readiness Criteria

ໂຄງການປັບທິດທາງຍຸດທະສາດ ແລະ ເສີມຄວາມປອດໄພພ້ອມແລ້ວສຳລັບ `1.0.0-beta.6` (ແລະ ການເລື່ອນຂັ້ນເປັນ `1.0.0` ຕາມມາຫຼັງຈາກການທົດສອບພາຍນອກ) ເມື່ອຜ່ານປະຕູຕໍ່ໄປນີ້**ທັງໝົດ**:

1. **Zero Discovery Residue:** `packages/core/src/discovery`, `packages/core/src/profiles` ແລະ `apps/cli/src/discovery` ຖືກລຶບອອກແລ້ວ; ການຄົ້ນຫາທົ່ວ repo ຢືນຢັນວ່າບໍ່ມີການອ້າງອີງລະຫັດ `discovery` / `--discover` / `recommend` ນອກເໜືອຈາກລາຍການປະຫວັດໃນ `CHANGELOG.md`.
2. **All P0 & P1 Fixes Verified:** ທຸກບັນຫາຄວາມປອດໄພ/ການສູນເສຍຂໍ້ມູນ P0 (S1–S8, Python TOML, `presets.ts` `EPERM`, ການແຍກ registry adapter, `package.json` `types`/ເວີຊັນ, `.gitignore`) ແລະ ຂໍ້ຜິດພາດ P1 ມີການທົດສອບ regression ສະເພາະ.
3. **Compliance Engine Green:** `zealakit check --json` ແລະ MCP `check` ຜ່ານການກວດສອບ schema (`schema/check.schema.json`) ທົ່ວ fixture ຂອງ Node, Go, Python ແລະ stack workspace, ລວມທັງການທົດສອບໄປ-ກັບ `--strict` ແລະ `--fix`.
4. **Agent Loop Verified:** ການທົດສອບການລວມລະບົບອັດຕະໂນມັດຈຳລອງຂັ້ນຕອນ `skills/zealakit/SKILL.md` (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) ຜ່ານ MCP ແລະ CLI `--json` ໂດຍບໍ່ມີຂໍ້ຜິດພາດ ຫຼື ການຂຽນທີ່ບໍ່ໄດ້ປ້ອງກັນ.
5. **Full Toolchain & CI Gate:** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack` ແລະ `pnpm test:integration` ທັງໝົດອອກດ້ວຍ `0` ໃນ `.github/workflows/ci.yml` ແລະ `.github/workflows/publish.yml`.
