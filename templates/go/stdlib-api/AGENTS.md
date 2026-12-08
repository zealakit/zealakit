# Agent instructions

This project uses Cursor skills and rules for **where files go** and **how to write idiomatic Go + DDD-layered code**.

## Always follow

- **Structure:** [.agents/skills/structure-ddd/SKILL.md](.agents/skills/structure-ddd/SKILL.md) — hexagonal layers, composition root, feature placement
- **Go stdlib HTTP:** [.agents/skills/go-stdlib/SKILL.md](.agents/skills/go-stdlib/SKILL.md) — `net/http`, middleware, config, slog, testing
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, port, and adapter design
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — layer boundaries and Dependency Rule (preserving existing DDD layout)
- **Rules:** [.agents/rules/](.agents/rules/)

Entry: `cmd/api/main.go`. Composition root: `internal/bootstrap`. Module path comes from `go.mod` (rewritten at scaffold time).

This is a **Go Standard Library** project — do **not** introduce Gin, Fiber, Echo, Chi, or other web frameworks unless the user explicitly asks.
