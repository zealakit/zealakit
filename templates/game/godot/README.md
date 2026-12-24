# Godot 4 Game Starter (`godot`)

Text-only Godot 4 starter with an isolated `game/` root (`game/project.godot`), feature-based layout, and a headless smoke test.

## Prerequisites
- Godot 4.x (`godot --version`)

## Run & Verify
```bash
# Headless smoke test
godot --headless --path game -s res://tests/test_smoke.gd

# Launch game window
godot --path game
```

Open `<project>/game/project.godot` in Godot 4 Editor so `res://` stays isolated from repo root metadata, `.agents/`, and future `raw-assets/` / `builds/` folders.

## Localization (`game/locales/`)
- Ships a text-only GNU gettext baseline: `game/locales/l10n.json`, `game/locales/messages.pot`, `game/locales/en-us.po`, `game/locales/vi-vn.po` (canonical lowercase BCP 47 tags), organized with `msgctxt` domain namespaces (`common`, `action`, `field`, `message`, `status`, `dialogue`; optional per-domain `.po` split on demand), plus `game/core/l10n.gd` (independent `text_locale` and `audio_locale`, OS locale normalization, `TranslationServer` mapping, BCP 47 fallback, `user://settings.cfg` persistence).
- Keep `.po`/`.pot`/`.csv`/`.srt`/`.vtt`/`.json` tracked as Git text (never LFS). Keep binary media (`.ogg`, `.wav`, `.mp3`, `.ogv`, `.png`, `.webp`, `.ttf`, `.otf`) in Git LFS.
- Create-on-demand localized media folders: `game/locales/audio/<locale>/`, `subtitles/<locale>/`, `video/`, `textures/<locale>/`, `fonts/`. Do **not** place VO audio in `translation_remaps` when `separateAudioLocale` is enabled.
- `zealakit check --json` hard-fails on invalid `l10n.json`, non-lowercase locale tags, fallback cycles, missing default-locale keys, or text/locale files in Git LFS, and warns on secondary-locale gaps, fuzzy entries, or VO remap conflicts (no regex UI-string lint).

## Optional Conventions (Create on Demand)
- `raw-assets/` — uncompiled DCC source files (Blender, PSD, Krita, raw WAV).
- `tools/` — project-specific export or asset validation helpers.
- `builds/` — exported executables (gitignored).
- `docs/` — GDD (`docs/product/gdd.md`), UX/UI spec, asset budgets, and `licenses.json`.
