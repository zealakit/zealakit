# Middleware and error handling

Inspect `src/bootstrap/create-app.ts` and existing middleware under `src/presentation/http/` to match the project's current error-handling and logging setup.

## Do

- Register cross-cutting middleware (request ID, structured logging, security headers, auth verification) in `src/bootstrap/create-app.ts` or `src/presentation/http/middleware/`.
- Translate typed domain/application errors (e.g., validation, not-found, conflict, unauthorized) into consistent HTTP status codes and JSON error payloads at one central presentation error boundary.
- Return generic messages for unexpected 5xx failures while logging structured diagnostics server-side.
- Verify authentication tokens/sessions at the middleware edge and pass a plain actor DTO inward.

## Don't

- Match error strings with brittle string equality when typed domain error classes or error codes can express the failure contract clearly.
- Throw HTTP status errors from `src/domain/` or `src/application/`.
- Leak stack traces, SQL/ORM errors, or internal file paths in HTTP responses.
