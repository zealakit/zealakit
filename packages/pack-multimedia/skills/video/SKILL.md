---
name: video
description: Storyboard/shot-list planning, game cutscene/loop presets, safe FFmpeg execution runner, and R/Y/G QA gates.
---

# Video Storyboard & Execution Pipeline (`video`)

Produce validated storyboard plans and run `ffmpeg`/`ffprobe` safely behind explicit approval.

## Workflow

1. Run `zealakit video --title "<name>" --duration <sec> --wpm <100-200> --out-dir <dir> --init --json` (add `--game-asset --preset <loop|cutscene|teaser> --fps <24-60>` for games).
2. Validate `<out-dir>/storyboard.json` via `zealakit video validate <out-dir>/storyboard.json --json`.
3. Probe optional local binaries with `zealakit video doctor --json` (read-only; never installs FFmpeg/Python).
4. **Execution & Approval Gate:** Preview commands safely first. Run real local processing only with `--execute --yes --provider local` (`shell: false`, strict arg allowlist, workspace confinement). When `ffmpeg` is absent, use the returned `hostHandoff` packet.
5. Require green/yellow QA (`-14 LUFS ± 1.0 LU`, `<= -1.0 dBTP`, A/V sync `<= 40ms`, complete `licenses.json`) before copying to final engine folders (`assets/video/`).
