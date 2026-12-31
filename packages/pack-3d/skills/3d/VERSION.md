# Targeted 3D Engine & Toolchain Versions

| Component | Baseline | Notes |
| --- | --- | --- |
| **glTF / GLB** | `2.0` | Canonical Y-up, meters, right-handed interchange format |
| **Godot** | `4.x` (`format=3` `.tscn`) | Vulkan/Compatibility renderer; native `.glb` import with `-col`/`-convcol` suffixes |
| **Three.js / WebGL** | `r160+` (ES modules) | `GLTFLoader`, `SRGBColorSpace`, Meshopt/Draco + KTX2 optional |
| **Blender** | `4.x LTS` | Headless `--background --python`, Principled BSDF 4.x socket names |
