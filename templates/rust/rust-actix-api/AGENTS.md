# Agent instructions

High-throughput Rust backend service template powered by **Actix Web** (`presentation/http -> application -> domain <- infrastructure`).

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — layered single-crate service + HTTP lifecycle contract
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Verify with: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`.
