# Dependency Injection

## Do

- **Constructor injection only** for application/domain collaborators
- Bind domain ports with **injection tokens** (`Symbol.for(...)`) in `bootstrap/modules/<feature>.module.ts`
- Keep module `providers` explicit, private by default, and testable; register a provider in **one** module, export it, and import that module wherever needed
- Keep default scope (`SINGLETON`); prefer `AsyncLocalStorage` / request context over request-scoped providers
- Honor ISP/LSP: narrow ports; substitutable adapters

## Don't

- `import type` a class injected via constructor DI (erases decorator metadata at runtime; use `import type` only for non-DI types)
- List the same provider class in multiple modules (creates separate instances)
- Service locator (`ModuleRef.get` / global containers) in business code
- Optional constructor deps that hide required collaborators
- Request-scoped providers unless truly required (`Scope.REQUEST` propagates to every dependent provider and disables `onModuleInit` / scheduled jobs)
- Run Nest DI through transpilers that omit decorator metadata (e.g. `tsx`)
- Concrete infrastructure types in domain constructors
