# API Design

## Do

- Request/response **DTOs** at the edge — never return ORM entities raw
- Pipes for transform/validate; interceptors for cross-cutting serialization/logging
- Explicit HTTP status codes: non-creating `POST` (sign-in, actions, search) → `200`; bodyless `DELETE` → `204`
- Validate nested objects/arrays explicitly; guard optional fields against `null` when "omitted, not null" is intended
- Coerce path/query params explicitly (avoid naive string-to-boolean coercion where `"false"` becomes `true`)
- Declare static routes before parameterized `:id` routes
- Skip response-wrapping interceptors on SSE / streamed endpoints
- Read decorator metadata with `reflector.getAllAndOverride` so handler overrides class metadata
- Version breaking changes (`URI` or header versioning — pick one and stay consistent)
- Stable error payload shape (status, code, message, details)

## Don't

- Manual object spreads or `@Exclude()` alone on plain ORM objects (map to explicit response DTOs)
- Register global guards/pipes/filters via `app.useGlobal*` when they need DI collaborators (use `APP_*` tokens)
- Business rules inside interceptors/pipes
- Unversioned breaking JSON field renames on public clients
