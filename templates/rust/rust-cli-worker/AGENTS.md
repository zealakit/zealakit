# Agent instructions

Lean Rust CLI, agent tooling & local worker separating `cli`, pure `core`, and `adapters`.

## Always follow

- **Structure:** [.agents/skills/structure/SKILL.md](.agents/skills/structure/SKILL.md) — `cli -> core <- adapters`
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md)
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md)

Verify with: `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`.
