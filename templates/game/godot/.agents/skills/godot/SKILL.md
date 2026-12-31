---
name: godot
description: Godot 4 (game/project.godot) conventions, local grounding, and security rules.
---

# Godot 4 Conventions (`godot`)

0. **Binding contract:** Follow Rule 0 of `.agents/skills/game-architecture/SKILL.md` as a hard gate before editing `game/`.
1. **Local grounding first:** Read `game/project.godot` (`config_version`, `config/features`, `renderer/rendering_method`) and any `game/addons/*/plugin.cfg` before writing version-sensitive GDScript or shaders.
2. **Isolated `res://` root:** Keep all runtime scenes, scripts, and imported assets inside `game/`. Never reference paths outside `res://` in scenes or scripts.
3. **Layout:**
   - `game/core/` — shared state, constants, and non-feature helpers.
   - `game/features/<name>/` — colocated `.gd` scripts and `.tscn` scenes per feature.
   - `game/levels/` — top-level playable scenes (`main.tscn`, plus create-on-demand `_sandbox/`, `world_01/`).
   - `game/locales/` — `l10n.json`, `messages.pot`, `en-us.po`, `vi-vn.po`, and create-on-demand `audio/`, `subtitles/`, `video/`, `textures/`, `fonts/`.
   - `game/shaders/` and `game/addons/` — create on demand only when real files belong in them (no empty `.gitkeep` stubs).
   - `game/tests/` — headless `SceneTree` smoke/unit tests.
4. **GDScript conventions:** Use explicit static types (`var speed: float = 220.0`), `snake_case` filenames/methods, `PascalCase` `class_name`, `#` comments (`# zealakit-ignore file-size:` only with reason), and Godot 4 text scene `format=3`.
5. **Security:** Avoid `@tool` scripts unless explicitly required and audited. Never combine `@tool` with `OS.execute`, `OS.create_process`, `OS.shell_open`, `OS.get_environment`, `HTTPRequest`, `HTTPClient`, or `load_resource_pack`. Never commit unvetted `.gdextension` binaries or inline `[sub_resource type="GDScript"]` payloads in `.tscn`/`.tres`.
6. **Localization:** Author text in GNU gettext (`game/locales/messages.pot`, `en-us.po`, `vi-vn.po`) using canonical lowercase BCP 47 tags (`en-us`, `vi-vn`), `msgctxt` domain namespaces (`common`, `action`, `field`, `message`, `status`, `dialogue`; optional per-domain `.po` splitting on demand), `tr()`, and `tr_n()`; load via `TranslationServer` + `game/core/l10n.gd` (`to_bcp47()` normalizes incoming OS tags, `to_godot_locale()` maps `vi-vn` -> `vi_VN` for `TranslationServer`). Keep PO `Language:` headers in POSIX `ll_CC` (`en_US`, `vi_VN`) for gettext tools while keeping filenames lowercase (`en-us.po`, `vi-vn.po`). Enforce Rule 9 of `.agents/skills/game-architecture/SKILL.md`: never dump `field` keys (stat/attribute/form labels) into `common` (shared cross-surface primitives: app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), and do not reintroduce the fixed legacy FE "everything in `common`" regression. Never put VO audio in `translation_remaps` when `separateAudioLocale` is enabled (`ResourceLoader` remaps follow `textLocale` only). Use `Font.fallbacks` for Vietnamese/CJK/RTL, single shared `.ogv` cutscenes with external `.vtt`/`.srt` tracks synced to `VideoStreamPlayer.stream_position`, and optional `packs[]` `.pck` DLC strictly at runtime (never `@tool`).
7. **Verify:** Run `godot --headless --path game -s res://tests/test_smoke.gd` and `zealakit check --json`.
