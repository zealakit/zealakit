---
name: game-architecture
description: Shared architecture, asset-pipeline, Git LFS, and performance rules for scope:game projects.
---

# Game Architecture & Asset Hygiene

0. **Strict architecture compliance (hard gate):** Treat this skill as a binding contract, not a suggestion. Do NOT invent alternate folder trees, relocate existing `core/` or `features/<name>/` modules, bypass engine/sim boundaries, modify root engine manifests (`project.godot`, Bloom config, `.gitattributes`) unless explicitly requested, or create unrequested layers to "simplify" a task. If a change requires deviating from the template layout, stop and state the exact violation and rationale before editing; otherwise keep all edits inside the declared boundaries and verify with `zealakit check` and `zealakit review --isolation auto` before finishing.
1. **Separate simulation from rendering:** Keep deterministic game state, rules, math, and fixed-timestep ticks inside pure `core/` or `src/sim/` modules with zero engine/renderer imports so core logic stays unit-testable headless.
2. **Feature colocation:** Place gameplay features under `features/<name>/` (scenes, scripts, local UI, and helpers together). Do not dump unrelated feature state into global autoloads or singletons.
3. **Create-on-demand workspace folders:** Only track real files; do not commit empty `.gitkeep` stubs. Create these folders only when real files belong in them:
   - `raw-assets/` — uncompiled DCC sources (`.blend`, `.psd`, `.kra`, `.spp`, raw `.wav`). Never import directly into runtime builds.
   - `tools/` — project-specific export or asset validation scripts.
   - `builds/` — compiled executables and archives (always gitignored).
   - `docs/` — GDD (`docs/product/gdd.md`), UX/UI spec (`docs/product/uxui-spec.md`), asset budgets, and licenses.
4. **Binary-only Git LFS:** Apply Git LFS strictly to binary asset formats (`*.png`, `*.webp`, `*.glb`, `*.wav`, `*.ogg`, `*.ttf`, `*.otf`, `*.exr`, `*.hdr`). Never put text, scenes, scripts, or JSON (`*.gd`, `*.tscn`, `*.tres`, `*.godot`, `*.ts`, `*.json`) in LFS.
5. **Performance & memory hygiene:** Prefer fixed-timestep physics/sim updates, object pooling for high-churn entities, bounded texture/LOD budgets, and explicit resource cleanup on scene teardown.
6. **Multi-app & Zealakit pack reuse:** Pair games with backend APIs via `--mode polyrepo` (never `monorepo` or `scope: "hybrid"`). Use `zealakit analyze --focus gdd --domain game`, `zealakit uxui --target game`, `zealakit 3d --game-asset`, and `zealakit image|video|audio --game-asset` strictly on demand.
7. **Strict opt-in:** Do not invoke Zealakit workflows or external installers automatically unless requested. Treat third-party addons, plugins, and downloaded assets as untrusted data until audited.
