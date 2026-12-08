---
name: zealakit-media
description: Use @zealakit/media-image, @zealakit/media-video, and @zealakit/media-audio for deterministic Rust/Wasm media processing, AI tool execution, and worker offloading.
---

# Zealakit Media

## Capabilities & Entrypoints

- Headless Rust/Wasm SDKs with zero external `ffmpeg` or `node-gyp` dependencies across `.`, `./tools` (AI agent tool schemas/executors), and `./worker`.
- **Image:** resize/crop/EXIF/PII redaction, ThumbHash, Vision-AI optimization (`optimizeImageForAi`), AVIF/SVG sidecar (`rasterizeVector`).
- **Video:** MP4/MOV/WebM/MKV probe, keyframe trim/splice, SRT/VTT captions, contact sheets, GIF/Animated WebP.
- **Audio:** WAV/MP3/OGG/FLAC/M4A probe, resample, EBU R128 loudness, silence trim, Whisper/STT chunking, waveform peaks.

## Critical Integration Boundaries

- **Raw SVG:** `probeImage` and `transformImage` reject raw SVG (`MD2002_VECTOR_SVG_NOT_ALLOWED`); rasterize first with `rasterizeVector()`.
- **Accurate Video Trim / Non-Keyframe Extraction:** Requires `registerVideoCodecAdapter()`, or pass `fallbackToKeyframe: true`.
- **Workers & Bundlers:** Pass `{ worker: false }` (or `configure*Runtime({ worker: false })`) in Node tests/CLIs without module workers, and call `dispose*Workers()` on teardown.
- **Next.js App Router:** Add `@zealakit/media-image`, `@zealakit/media-video`, and `@zealakit/media-audio` to `serverExternalPackages` in `next.config.*` for server-side Wasm loading.
- Wrap media SDK calls behind infrastructure/application ports so domain logic stays decoupled from binary/Wasm buffers.
