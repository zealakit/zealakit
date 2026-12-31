# Game Design & Cross-Pack Handoff (`gdd`)

Use lazily when `--focus gdd` or `--domain game` is active.

## Checklist

1. **Core Loop & Win/Fail State:** describe the 30-second micro-loop, session macro-loop, player agency, and explicit win/loss conditions.
2. **Progression & Economy Invariants:** define currencies/resources, sources vs sinks, anti-inflation caps, and server-authoritative mutation boundaries (never trust client totals).
3. **Feel & Frame-Data Notes:** capture input buffering, coyote time, hitstop/recovery frames, cooldowns, and separate `uiMotion` vs `worldFeedback` reduced-motion toggles.
4. **Encounter Pacing & Balance:** document difficulty curve, telegraphing windows, retry friction, and measurable balance telemetry.
5. **Save / State & Security Rules:** version save schemas, validate imports/checksums, enforce tamper-resistant network packets, and never execute untrusted mods/scripts.
6. **Cross-Pack Handoffs:**
   - `pack-uxui --target game`: HUD safe margins, diegetic vs HUD split, input-modality matrix.
   - `pack-multimedia --game-asset`: sprites/tiles (`--tileable`, `--transparent`, `--sprite-grid`), loopable BGM/SFX (`--loop`, `--bpm`, `--key`, `--stem`), cutscene/loop videos.
   - `pack-3d --game-asset`: `+Y up` scale, triangle/texture/LOD budgets, PBR maps, collision suffixes (`-col`), `handoff.json`.
