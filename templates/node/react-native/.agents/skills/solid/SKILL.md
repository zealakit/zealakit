---
name: solid
description: >-
  Pragmatic SOLID micro-design (SRP, OCP, LSP, ISP, DIP) for TypeScript/Node,
  Go, and Python projects. Use when designing, implementing, or refactoring
  modules, entities, use-cases, ports, adapters, hooks, or components inside
  existing DDD or feature-sliced layouts.
---

# SOLID Principles (Pragmatic, DDD-Aware)

Use SOLID for **micro-level** module, component, and function design inside the project's existing layout.

- **Inspect first:** Read the project's manifest (`package.json`, `go.mod`, or `pyproject.toml`), configs, and an existing canonical module before designing or refactoring so you match the active language/framework version and repo conventions.
- **DDD** owns bounded contexts, aggregates, and existing folder structure (`domain/`, `application/`, `infrastructure/`, `presentation/`, `bootstrap/`).
- **Clean Architecture** (on backend/server & hybrid server lanes, `.agents/skills/clean-architecture/SKILL.md`) owns cross-layer dependency direction; frontend clients follow `.agents/skills/project-structure/SKILL.md`.
- **SOLID** governs how individual entities, use-cases, ports, adapters, hooks, and components stay focused, composable, and easy to change.

Never rename existing folders or introduce wrapper layers solely to look "textbook SOLID".

## The Five Principles in Practice

### 1. Single Responsibility (SRP)
Give each module, class, hook, or function **one reason to change**.
- Split transport parsing/serialization, business rules, and persistence I/O into separate units rather than packing all three into one route handler, component, or god-file.
- Split oversized components or services when state management, data fetching, and presentation evolve independently.

### 2. Open/Closed (OCP)
Extend behavior by adding new implementations, strategies, or plugins rather than growing tangled `if/else` or `switch` chains across existing callers.
- **TypeScript:** Prefer discriminated unions + handler maps, strategy functions, or composition over inheritance hierarchies.
- **Go:** Compose small structs and pass behavior via function types or narrow interfaces.
- **Python:** Use `Protocol` strategies, registries, or callables instead of branching on concrete adapter types inside use-cases.

### 3. Liskov Substitution (LSP)
Every implementation of a port, base type, or shared contract must honor its callers' expectations without surprises.
- Adapters implementing the same repository/gateway port must return consistent domain errors (e.g., translating `sql.ErrNoRows` or `mongo.ErrNoDocuments` to the domain's `NotFound` error—never leaking driver-specific errors or returning unexpected `null`/`undefined`).
- Do not throw `NotImplementedError` from methods required by a shared contract; split the contract instead (ISP).

### 4. Interface Segregation (ISP)
Keep contracts **small and consumer-owned** (`1–3` focused operations).
- Define ports next to the consumer (`domain/<feature>/` or `application/<feature>/`), never as monolithic service-wide interfaces (e.g., do not inject a fat `sqlc.Querier` or generic `Repository[T]` when a use-case only needs `FindByID` and `Save`).
- **TypeScript:** Prefer `type` aliases over `interface` for ports, DTOs, and component props (use `interface` only when TypeScript declaration merging requires it).
  ```ts
  export type ItemFinder = {
    findById(id: string): Promise<Item | null>;
  };
  ```
- **Go:** Define small interfaces in the consuming package (`type Cache interface { Get(ctx context.Context, key string) (string, error) }`).
- **Python:** Use narrow `typing.Protocol` classes near the consumer rather than wide base classes.

### 5. Dependency Inversion (DIP)
High-level policies (domain rules, use-cases, feature logic) depend on **abstractions (ports)**, not concrete infrastructure (ORM clients, HTTP SDKs, DB pools, clocks, random generators).
- Wire concrete adapters to ports **only** in the composition root (`bootstrap/`, `container.py`, `app.go`, or app-level provider setup).
- Pass dependencies explicitly via constructors/factories—never hide mutable singletons or global DB pools inside domain or application modules.

## Mapping SOLID to Existing DDD Building Blocks

When a project uses DDD layers, apply SOLID **inside** those layers without adding parallel abstractions:

| DDD Building Block | SOLID Role |
|---|---|
| **Entity / Value Object** (`domain/`) | **SRP + LSP**: Enforce invariants and domain behavior with zero framework/ORM imports. |
| **Domain Service / Use-Case** (`application/`) | **SRP + DIP**: Orchestrate one workflow through narrow injected ports. |
| **Port / Repository Contract** (`domain/` or `application/`) | **ISP + DIP**: Small consumer-defined contract (`type` in TS, `interface` in Go, `Protocol` in Python). |
| **Adapter / Mapper** (`infrastructure/`) | **SRP + OCP + LSP**: Implement one port, map ORM/SQL/BSON/SDK models and errors at the boundary. |
| **Controller / Router / UI Screen** (`presentation/` or `features/`) | **SRP**: Validate input, call one use-case/hook, and render or map output. |

## File Size & Decomposition Budgets

`zealakit check` enforces role-aware SLOC budgets (`ARCH_FILE_SIZE_EXCEEDED`; linters handle syntax/style, while `zealakit check` enforces cross-framework file modularity including `.astro`, `.vue`, and `.svelte` with `<style>` blocks and comments excluded):

| Role | Soft Budget (`info`) | Hard Ceiling (`warn`, fails `--strict`) | Recommended Split |
| :--- | :---: | :---: | :--- |
| **UI component** (`.tsx`, `.jsx`, `.vue`, `.svelte`, `.astro`, or UI screens/widgets) | `350` SLOC | `700` SLOC | `index.tsx` orchestrator + sibling sub-components (`components/`), hooks/composables (`use-*.ts`), pure types (`*.types.ts`), and static data (`*.data.ts`) |
| **Service / module** (hooks, stores, composables, backend services, repositories) | `600` SLOC | `1,000` SLOC | Focused helper modules, mappers, or sub-services inside the same feature/layer |

- **Auto-exempt:** Static data/catalogs (`catalog/`, `constants/`, `data/`, `locales/`, `*.data.ts`, pure-data modules with no logic/JSX), tests (`*.test.*`, `*.spec.*`, `*_test.go`, `test_*.py`), stories, `*.d.ts`, and generated files (`*.generated.*`, `@generated`).
- **Auditable waiver:** When a file is genuinely cohesive above budget, place `// zealakit-ignore file-size: <reason>` (Python: `# ...`, SFC template: `<!-- ... -->`) in the first 10 lines. Empty reasons are rejected, and active waivers remain visible as `ARCH_FILE_SIZE_WAIVED` (`info`).

## Pragmatic Guardrails (When NOT to Over-Engineer)

- **No single-implementation wrapper interfaces for trivial helpers** (pure string/date/math formatters, internal mappers, or one-off scripts).
- **No artificial indirection for simple UI primitives** (buttons, badges, cards, small presentational components). Keep props focused, not wrapped in factory hierarchies.
- **Follow the Rule of Three** before extracting generic abstractions or base classes; prefer small explicit duplication over the wrong abstraction.
- **Respect non-DDD templates**: In frontend SPAs, hybrid apps, or tiny workers, apply SRP/ISP/DIP to hooks, composables, `lib/` services, and API clients without inventing unused backend layers.

## Pre-Completion Self-Check

Before finishing a task, verify:
1. Does every new/modified file have one clear responsibility (no mixed transport + business rules + DB queries)?
2. Are all new ports narrow (`1–3` methods), consumer-owned, and free of driver/ORM/framework types?
3. Are TypeScript contracts written with `type` aliases (unless declaration merging requires `interface`)?
4. Are concrete adapters wired in the existing composition root rather than instantiated inside use-cases or handlers?
5. Did I avoid adding unnecessary wrapper interfaces or abstractions for trivial helpers or simple UI components?
6. **Static & Structure Verify:** Did `zealakit check`, structure-skill audit, lint/format, typecheck, and non-interactive build/unit tests pass cleanly (leaving live app/dev-server startup to the user)?
