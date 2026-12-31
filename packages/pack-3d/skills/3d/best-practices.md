# 3D Production Best Practices (Godot 4 & Web 3D)

- **Scale & Pivot:** Work in meters (`+Y up` on export). Apply scale `(1,1,1)` and rotation `(0,0,0)`; place pivots at ground contact (`y = 0`) for props.
- **Topology & Budgets:** WebGL `<= 50k` tris / `<= 2K` textures / `<= 10 MiB`; Godot 4 `<= 150k` tris / `<= 4K` source textures. Author `LOD0` (`100%`), `LOD1` (`45–50%`), `LOD2` (`18–25%`).
- **UVs & PBR:** Non-overlapping `UV0` (`>= 4px` island padding @ 2K); keep `baseColor`/`emissive` in `sRGB` and `normal`/`roughness`/`metallic`/`ao` in linear space.
- **Collisions:** Separate simplified hulls from visual meshes (Godot `-col` / `-convcol` suffix).
- **Rigging & Animation:** Cap skeletal joints `<= 64` for web/mobile, `<= 4` bone weights per vertex, clip names in `lower_snake_case`.
- **Safety & Rights:** Never execute untrusted `.blend`/`.py` scripts directly; track provenance in `licenses.json` with `approvalRequired: true`.
