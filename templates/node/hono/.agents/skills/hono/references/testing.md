# Testing

Inspect `package.json` and `test/` to match the project's installed test runner and app-factory helpers.

## Do

- **Domain & application unit tests:** Test entities, value objects, and use-cases directly with in-memory or fake port implementations—zero HTTP server or database required.
- **Presentation / HTTP tests:** Build the app via the bootstrap factory (`createApp`) with test doubles or a test container and invoke requests in-process (no port binding) to verify routing, validation, status codes, and response shapes.
- **Infrastructure tests:** Keep real DB/external-service adapter tests isolated and opt-in so default test runs stay fast and deterministic.

## Don't

- Start a listening TCP server in unit tests when in-process request dispatch is available.
- Reach into private module internals or mock Hono internals instead of testing observable behavior across boundaries.
