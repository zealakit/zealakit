# Deprecated 3D APIs & Patterns to Avoid

- **Godot:** `Spatial`, `MeshInstance`, `ImmediateGeometry`, legacy `.dae`/`.escn` exports (use `Node3D`, `MeshInstance3D`, and `.glb` in Godot 4.x).
- **Three.js:** `renderer.outputEncoding = THREE.sRGBEncoding`, `useLegacyLights`, `Geometry` (replaced by `outputColorSpace = THREE.SRGBColorSpace`, physical lighting, and `BufferGeometry`).
- **Blender 4.x:** `"Specular"` socket on `Principled BSDF` (renamed to `"Specular IOR Level"`), legacy `use_auto_smooth` mesh flags (replaced by Smooth by Angle modifier).
