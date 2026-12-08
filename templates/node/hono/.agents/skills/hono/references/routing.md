# Routing (Pattern-First)

Inspect `src/presentation/http/api/v1/feature-a/feature-a.routes.ts` and `src/bootstrap/create-app.ts` to match the installed Hono version's exact router API.

## Do

- Export a factory function per feature (`create<Feature>Routes(deps)`) that accepts only the application handlers it needs.
- Mount versioned feature sub-routers under `/api/v1/<feature>` from `src/bootstrap/create-app.ts`.
- Keep each route handler focused on three steps: validate/parse transport input → execute one application command/query → map the result to a response DTO and status code.
- Validate payloads and params at the edge before constructing application commands.

## Don't

- Import concrete infrastructure adapters or ORM clients inside route files.
- Pass Hono context or raw HTTP request objects into `src/application/` or `src/domain/`.
- Put multi-step business orchestration or domain invariant checks inside route callbacks.
- Hardcode cross-feature route dependencies; mount each bounded context independently in `bootstrap/`.
