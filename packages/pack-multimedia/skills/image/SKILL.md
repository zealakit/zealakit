---
name: image
description: Offline-first image art direction, aspect ratios, composition, lighting, game sprite/tile metadata, and host/local/api provider execution.
---

# Image Asset Specification & Execution (`image`)

Generate deterministic image specs first, then dispatch through `host`, `local`, or user-configured `api` providers safely.

## Workflow

1. Run `zealakit image --title "<name>" --aspect <16:9|9:16|1:1|4:5|21:9> --out-dir <dir> --init --json` (add `--game-asset --tileable --transparent --sprite-grid <CxRxPx>` for game art).
2. Align `palette` hex tokens with `docs/product/uxui-spec.md`; lock camera elevation, focal length, and key-light angle across series.
3. Enforce asset budgets (`master: png`, `delivery: avif/webp` or `png/webp` for games, `<= 400 KiB` hero web slots) and negative guardrails.
4. Keep `licenses.json` updated with source, license, and attribution entries.
5. **Execution & Approval Gate:** Without `--execute`, runs stay in preview mode. With `--execute --provider <host|api>`: `host` emits a structured `hostHandoff` packet; `api` pauses unless `--yes` is explicitly confirmed alongside HTTPS env vars (`ZEALAKIT_IMAGE_API_URL` / `ZEALAKIT_IMAGE_API_KEY`).
