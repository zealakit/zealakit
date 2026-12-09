# Agent instructions

Lean Tauri v2 + React/Vite desktop app with UI-independent Rust core (`commands -> core <- adapters`) and a single typed `src/lib/desktop-bridge.ts`.

## Always follow

- **Structure:** [.agents/skills/desktop-structure/SKILL.md](.agents/skills/desktop-structure/SKILL.md) — `desktop-structure` boundaries
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Verify Rust core with: `cargo fmt --manifest-path src-tauri/Cargo.toml --check`, `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`, `cargo test --manifest-path src-tauri/Cargo.toml`.
