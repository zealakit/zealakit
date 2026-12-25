# @zealakit/zlk-pack-multimedia

Execution-ready, offline-first multimedia pack for Zealakit (`image`, `video`, `audio`) with pluggable `host`, `local`, and `api` provider adapters.

- **Protocol:** `v1` (`zealakitPack.id = "multimedia"`)
- **License:** `Apache-2.0`
- **External dependencies:** Zero bundled media or ML binaries. Optional local runtimes (`ffmpeg`, `ffprobe`, `spleeter`, `mediapipe`) are probed read-only (`shell: false`).
- **Safety:** Safe by default (`planned`). Real execution requires explicit `--execute --yes`; `licenses.json` and `approvalRequired: true` are enforced on every path; `--out-dir` is confined inside the workspace.

## Commands & Execution Flags

- `zealakit image [--title <t>] [--aspect 16:9] [--style <s>] [--game-asset] [--tileable] [--transparent] [--sprite-grid 4x4x64]`
- `zealakit video [--title <t>] [--duration <s>] [--wpm <n>] [--game-asset] [--preset loop|cutscene|teaser] [--fps 30]`
- `zealakit audio [--title <t>] [--duration <s>] [--wpm <n>] [--game-asset] [--loop] [--bpm 120] [--key Am] [--stem bgm|sfx|vo|ambience] [--fade-in 250] [--fade-out 1000]`
- Shared execution flags: `--out-dir <dir>`, `--provider <auto|host|local|api>`, `--execute`, `-y|--yes`, `--input <file>`, `--output <file>`, `--host-capabilities <list>`, `--init`, `--prompt`, `--json`.
- Utilities: `zealakit image doctor [--json]`, `zealakit video validate <file> [--json]`.

## Provider Adapters (`src/providers/`)

- **`host` (Host-First Yielding fallback):** Emits a structured `hostHandoff` packet (`expectedOutputPath`, `specArtifactPath`, `licensesPath`, `promptBrief`, `nextVerifyCommands`) so the calling AI agent can invoke native host media tools.
- **`local`:** Runs validated `ffmpeg`/`ffprobe` args with `shell: false`, strict metacharacter/protocol/flag allowlisting, stripped ambient env (`NODE_OPTIONS`, `LD_PRELOAD`, `DYLD_INSERT_LIBRARIES`), timeout, and path confinement.
- **`api`:** Optional user-configured HTTPS endpoint via env vars (`ZEALAKIT_MEDIA_API_URL` + `ZEALAKIT_MEDIA_API_KEY`, or kind-specific `ZEALAKIT_<KIND>_API_URL` + `ZEALAKIT_<KIND>_API_KEY`). Never hardcodes keys or silently incurs API cost.

## Bundled Skills

- `skills/image/SKILL.md`
- `skills/video/SKILL.md`
- `skills/audio/SKILL.md`
