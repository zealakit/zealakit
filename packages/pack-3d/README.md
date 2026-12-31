# @zealakit/zlk-pack-3d

Execution-ready, offline-first 3D model builder, contract validator, and cross-pack provider (`pack-uxui`, `pack-multimedia`, `pack-coding`) for Zealakit.

- **Protocol:** `v1` (`zealakitPack.id = "3d"`)
- **License:** `Apache-2.0`
- **External dependencies:** Zero bundled 3D/GPU binaries. Optional local tools (`blender`, `godot`, `gltfpack`, `gltf-transform`, `vork`) are probed read-only (`shell: false`).
- **Safety:** Safe by default (`planned`). Local/API execution requires explicit `--execute --yes`; `--out-dir` is confined inside the workspace; `licenses.json` and `approvalRequired: true` are enforced.

## Commands

- `zealakit 3d plan [--profile webgl-threejs|gltf-glb|godot4] [--export glb|gltf|fbx|godot-tscn|web-three] [--shape crate|cube|cylinder|uv_sphere] [--game-asset] [--out-dir <dir>] [--provider auto|host|local|api] [--execute] [--yes] [--init] [--prompt] [--json]`
- `zealakit 3d validate <scene-spec.json> [--require-licenses] [--json]`
- `zealakit 3d audit <scene-spec.json> [--json]`
- `zealakit 3d doctor [--json]`

## Bundled References

- `skills/3d/SKILL.md`
- `skills/3d/VERSION.md`
- `skills/3d/breaking-changes.md`
- `skills/3d/deprecated-apis.md`
- `skills/3d/best-practices.md`
- `skills/3d/current-best-practices.md`
