# Agent instructions

Pure runtime-agnostic Rust core decoupled from thin Wasm/FFI bindings.

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — `bindings -> core`
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Verify with: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`.
