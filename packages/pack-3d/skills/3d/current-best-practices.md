# Current Best Practices (Godot 4 & Web 3D / glTF 2.0)

- Keep a single canonical `.glb` source per asset in meters (`+Y up`, pivot at ground contact, applied scale/rotation).
- Ship `LOD0`/`LOD1`/`LOD2` tiers matching profile budgets (`<= 50k` tris WebGL, `<= 150k` tris Godot 4).
- Separate collision hulls (`-col` / `-convcol` in Godot 4; simple boxes/capsules in Three.js).
- Use `sRGB` strictly for color/emissive maps and linear color space for normal/ORM/roughness/metallic/AO maps.
- Compress web delivery geometry with Meshopt/Draco and textures with KTX2/BasisU; validate against `scene-spec.json` and `licenses.json` (`approvalRequired: true`) before handoff.
