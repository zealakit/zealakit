---
name: game-architecture
description: Shared architecture, asset-pipeline, Git LFS, and performance rules for scope:game projects.
---

# Game Architecture & Asset Hygiene

0. **Strict architecture compliance (hard gate):** Treat this skill as a binding contract, not a suggestion. Do NOT invent alternate folder trees, relocate existing `core/` or `features/<name>/` modules, bypass engine/sim boundaries, modify root engine manifests (`project.godot`, Bloom config, `.gitattributes`) unless explicitly requested, or create unrequested layers to "simplify" a task. If a change requires deviating from the template layout, stop and state the exact violation and rationale before editing; otherwise keep all edits inside the declared boundaries and verify with `zealakit check` and `zealakit review --isolation auto` before finishing.
1. **Separate simulation from rendering:** Keep deterministic game state, rules, math, and fixed-timestep ticks inside pure `core/` or `src/sim/` modules with zero engine/renderer imports so core logic stays unit-testable headless.
2. **Feature colocation:** Place gameplay features under `features/<name>/` (scenes, scripts, local UI, and helpers together). Do not dump unrelated feature state into global autoloads or singletons.
3. **Create-on-demand workspace folders:** Only track real files; do not commit empty `.gitkeep` stubs. Create these folders only when real files belong in them:
   - `raw-assets/` — uncompiled DCC sources (`.blend`, `.psd`, `.kra`, `.spp`, raw `.wav`). Never import directly into runtime builds.
   - `tools/` — project-specific export or asset validation scripts.
   - `builds/` — compiled executables and archives (always gitignored).
   - `docs/` — GDD (`docs/product/gdd.md`), UX/UI spec (`docs/product/uxui-spec.md`), asset budgets, and licenses.
4. **Binary-only Git LFS:** Apply Git LFS strictly to binary asset formats (`*.png`, `*.webp`, `*.glb`, `*.wav`, `*.ogg`, `*.mp3`, `*.ogv`, `*.ttf`, `*.otf`, `*.exr`, `*.hdr`). Never put text, scenes, scripts, catalogs, subtitles, or JSON (`*.gd`, `*.tscn`, `*.tres`, `*.godot`, `*.ts`, `*.json`, `*.po`, `*.pot`, `*.csv`, `*.srt`, `*.vtt`) in LFS.
5. **Performance & memory hygiene:** Prefer fixed-timestep physics/sim updates, object pooling for high-churn entities, bounded texture/LOD budgets, and explicit resource cleanup on scene teardown.
6. **Multi-app & Zealakit pack reuse:** Pair games with backend APIs via `--mode polyrepo` (never `monorepo` or `scope: "hybrid"`). Use `zealakit analyze --focus gdd --domain game`, `zealakit uxui --target game`, `zealakit 3d --game-asset`, and `zealakit image|video|audio --game-asset` strictly on demand.
7. **Strict opt-in:** Do not invoke Zealakit workflows or external installers automatically unless requested. Treat third-party addons, plugins, and downloaded assets as untrusted data until audited.
8. **Localization & media hygiene:** Ship a text-only baseline (`l10n.json` + default/baseline catalogs using canonical lowercase BCP 47 tags such as `en-us`, `vi-vn` for filenames, manifests, and lookups). Create localized `audio/`, `subtitles/`, `textures/`, `fonts/`, and (where supported) `video/` folders on demand (zero `.gitkeep` stubs). Keep `textLocale` and `audioLocale` independent. Prefer one shared cutscene video with external `.vtt`/`.srt` tracks where supported by the engine (or scripted in-engine sequences + VO where no video decoder exists), keep textless art separate from text overlays, and leave 30–50% layout headroom for text expansion (no hardcoded pixel boxes).
9. **Namespace boundary contract (hard gate):** Separate translation keys strictly by domain across FE and `scope: game` (FE templates: `en` / `vi` or lowercase BCP 47; `scope: game`: canonical lowercase BCP 47 such as `en-us`, `vi-vn`):
   - `field` (mandatory when form/entity labels exist): form labels, input placeholders, column headers, filter/attribute names, and entity/item stat labels (e.g., `field.email`, `field.order_total`, `field.attack_power`, or `field:KEY` / `msgctxt "field"` per framework). **Never** dump `field` keys into `common`.
   - `common`: shared cross-surface primitives (`app/brand chrome`, `ok`, `cancel`, `loading`, `back`, `yes`, `no`) that do not belong to `action`, `field`, `message`, `status`, or `dialogue`.
   - `action`: verbs/buttons/triggers (`save`, `submit`, `retry`, `equip`, `drop`).
   - `message`: validation errors, toasts, confirmations, system notices.
   - `status` (game): buffs/debuffs, HUD states, cooldowns, quest/network/save states.
   - `dialogue` (game): NPC/branching speech, lore/cues (`dialogue/<chapter>.json` or per-domain `.po` splits created strictly on demand).
   - Do **NOT** collapse `field` into `common` to "save files" or "keep things flat." If a project has zero form/entity fields yet, keep `field` absent (create-on-demand, no empty `.gitkeep` stubs) rather than stuffing `common`. The legacy FE "everything in `common`" regression is already fixed — do not reintroduce it in templates, scaffolds, or generated locale files.
