---
name: structure-ddd
description: >-
  Hexagonal / Clean Architecture layout for this Go API: domain, application,
  presentation, infrastructure, bootstrap. Use when scaffolding features,
  placing files under internal/, wiring the composition root, or reviewing
  layer boundaries.
---

# Structure DDD (Hexagonal) — Go

**Organize by architectural layer first, feature second.** Do not invent a parallel `internal/features/*` tree.

Aligns with [go-stdlib](../go-stdlib/SKILL.md) for HTTP and tooling.

**Clean blank start:** This scaffold starts lean without dummy `feature-a`/`featurea` modules, `hello.go` sample noise, or empty `.gitkeep` folders; `GET /health` is wired in `internal/presentation/http/router.go` and verified in `router_test.go`.

Keep small endpoints simple with thin handlers + focused services, and promote into `internal/domain/<feature>/`, `internal/application/<feature>/`, `internal/infrastructure/persistence/<feature>/`, `internal/presentation/http/api/v1/<feature>/`, and `internal/bootstrap/<feature>.go` when domain rules or persistence grow.

## Critical rules

1. **Layer-first paths** — features appear under each layer they need (`internal/domain/<feature>/`, `internal/application/<feature>/`, …).
2. **Dependency direction** — `presentation → application → domain ← infrastructure`. Domain has **zero** `net/http` / DB / framework imports.
3. **Features do not import each other** — cross-feature work goes through application ports or domain events.
4. **Composition root only in bootstrap / cmd** — construct concrete adapters and handlers in `internal/bootstrap` (called from `cmd/api`).
5. **Handlers stay thin** — decode HTTP → call application use case → encode HTTP; no business rules in presentation.
6. **Interfaces near consumers** — define ports where they are used (often application or domain); implement them in infrastructure.
7. **Avoid empty abstractions** — do not add repository interfaces until there is real persistence.
8. **Avoid empty stubs** — keep app code in `internal/`; do not pre-create empty `pkg/` or `tests/` `.gitkeep` folders.
9. **Inspect manifest & existing code before adding files** — check `go.mod`, `Makefile`, and existing packages; reuse handlers, middleware, and utilities instead of duplicating.
10. **No third-party web frameworks** — stay on `net/http` unless the user explicitly requests otherwise.

## Top-level layout

| Folder | Responsibility |
| --- | --- |
| `cmd/api/` | `main` — signals, call bootstrap, exit codes |
| `internal/domain/` | Entities, VOs, domain events, repository **ports** |
| `internal/application/` | Use cases / commands / queries |
| `internal/presentation/http/` | Handlers, middleware, router, JSON helpers |
| `internal/infrastructure/` | Config, logging, future adapters |
| `internal/bootstrap/` | Wire dependencies; build `App` |

Entry: `cmd/api/main.go`.

## Dependency map

```text
presentation ──► application ──► domain
                      ▲             ▲
                      │             │
bootstrap (compose) ──┘             │
infrastructure ─────────────────────┘
```

## Scaffold a new feature (checklist)

```text
- [ ] internal/domain/<feature>/ … ports + entities as needed
- [ ] internal/application/<feature>/ … use case / service
- [ ] internal/presentation/http/api/v1/<feature>/ … thin feature handlers (non-domain endpoints go in handler/)
- [ ] Register routes in presentation/http/router.go
- [ ] Wire constructors in internal/bootstrap
- [ ] Add table-driven tests with net/http/httptest
- [ ] No imports from other features' infrastructure
```

## Growth, Boundaries & Testing

- **Package discipline:** Keep internals unexported, wrap errors explicitly (`fmt.Errorf("...: %w", err)`), define small consumer-side interfaces, and ban `util/` or `common/` dumping packages.
- **Boundary contracts:** Pass typed structs and domain error values across layers—never leak `*http.Request` or raw `map[string]any` into `domain/` or `application/`.
- **Config, tests & static verification:** Centralize env loading in `internal/infrastructure/config/`, co-locate `*_test.go` table-driven tests beside each package, and before reporting completion run `zealakit check`, `go vet ./...`, and `go test ./...`, then present the exact run command (`go run ./cmd/api`) for the user.

## Progressive disclosure

- [folder-layout.md](references/folder-layout.md)
- [layer-rules.md](references/layer-rules.md)
- [composition-root.md](references/composition-root.md)
- [add-endpoint.md](references/add-endpoint.md)
