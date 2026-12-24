---
name: audio
description: Voiceover pacing, BGM/SFX cue sheets, game loop/BPM/key/stem metadata, loudness normalization, and safe execution adapters.
---

# Audio & Voiceover Execution (`audio`)

Design loudness-compliant voiceover, BGM loop, ambience, and SFX workflows with safe provider dispatch.

## Workflow

1. Run `zealakit audio --title "<name>" --duration <sec> --wpm <100-200> --out-dir <dir> --init --json` (add `--game-asset --loop --bpm <n> --key <k> --stem <bgm|sfx|vo|ambience> --fade-in <ms> --fade-out <ms>` for game stems).
2. Keep BGM/ambience loops trimmed to zero-crossing bar boundaries; keep SFX/VO lead silence `<= 10ms`.
3. Target `48 kHz / 24-bit WAV` master (`-14 LUFS` / `-1.0 dBTP`) and `AAC 192k` or `OGG Vorbis` delivery.
4. **Execution & Approval Gate:** Preview commands safely first. Run local `ffmpeg` normalization only with `--execute --yes --provider local` (`shell: false`, confined paths). Record every music/SFX license in `licenses.json`.
