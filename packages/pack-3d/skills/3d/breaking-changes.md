# Key Breaking Changes to Avoid

## Godot 3 → 4

- Scene format bumped to `format=3`; `Spatial` renamed to `Node3D`; `MeshInstance` renamed to `MeshInstance3D`.
- Normal maps follow OpenGL (`+Y`) conventions; verify tangents on mirrored UVs.
- Legacy `.dae`/`.escn` pipelines are superseded by `.glb` binary imports.

## Three.js (`r152+` / `r160+`)

- `renderer.outputEncoding = sRGBEncoding` was replaced by `renderer.outputColorSpace = THREE.SRGBColorSpace`.
- Physical lighting uses candela/lumens (`useLegacyLights` removed in `r165`).
- Import `GLTFLoader` from `three/examples/jsm/loaders/GLTFLoader.js` (not global `THREE`).

## Blender 3.x → 4.x

- `Principled BSDF` removed `"Specular"` in favor of `"Specular IOR Level"`, and moved `"Subsurface"` controls into `"Subsurface Weight"`.
- `export_scene.gltf` uses `export_yup=True` and `export_apply=True`; verify custom modifier application before export.
