---
name: 3d
description: Execution-ready 3D model building (procedural bpy, Godot 4 .tscn, Three.js loader), PBR/LOD budgets, validation, and cross-pack handoffs.
---

# 3D Model Builder & Cross-Pack Provider (`3d`)

Generate deterministic 3D specs, procedural Blender (`bpy`) build scripts, engine scaffolds, and `handoff.json` manifests for `pack-uxui`, `pack-multimedia`, and `pack-coding`.

## Workflow

1. Plan & scaffold: `zealakit 3d plan --profile <webgl-threejs|gltf-glb|godot4> --export <glb|gltf|fbx|godot-tscn|web-three> --shape <crate|cube|cylinder|uv_sphere> --out-dir <dir> [--game-asset] --init --json`.
2. Validate & audit: `zealakit 3d validate <out-dir>/scene-spec.json --require-licenses --json` and `zealakit 3d audit <out-dir>/scene-spec.json --json` (`exit 3` on failure).
3. Probe optional local binaries: `zealakit 3d doctor --json` (`blender`, `godot`, `gltfpack`, `gltf-transform`, `vork`).
4. **Execution & Approval Gate:** Review `build_asset.py` before running `--execute --yes --provider local` (`shell: false`, confined paths). When Blender is absent, use the structured `hostHandoff` packet.
5. Pass `<out-dir>/handoff.json` downstream to `pack-uxui` (HUD/diegetic framing), `pack-multimedia` (turntable/trailer), and `pack-coding` (loader wiring).

## Progressive Engine References

- [VERSION.md](VERSION.md) — targeted engine/toolchain versions
- [breaking-changes.md](breaking-changes.md) — Godot 3→4, Three.js color/loader, and Blender 4.x BSDF pitfalls
- [deprecated-apis.md](deprecated-apis.md) — removed/legacy engine & shader APIs to avoid
- [best-practices.md](best-practices.md) & [current-best-practices.md](current-best-practices.md) — clean-room topology, UV, PBR, LOD, collision, and export conventions
