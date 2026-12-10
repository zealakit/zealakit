# Folder layout

```text
cmd/api/main.go
internal/
  bootstrap/
    app.go
    <feature>.go             # per-feature composition factories (when added)
  domain/
    <feature>/               # aggregates, VOs, repository ports
  application/
    <feature>/               # use cases / commands / queries
  infrastructure/
    config/
    logging/
    persistence/<feature>/   # repository adapters
  presentation/http/
    handler/                 # health, hello (non-domain endpoints)
    api/v1/<feature>/        # feature HTTP handlers
    middleware/
    respond/
    router.go
    server.go
pkg/                         # public libs only if needed
```

## Where does X go?

| Need | Location |
| --- | --- |
| New REST endpoint for a feature | `presentation/http/api/v1/<feature>/` + register in `router.go` |
| Business rule / aggregate | `domain/<feature>/` |
| Use case | `application/<feature>/` |
| DB / external API client | `infrastructure/…` adapter |
| Wire constructors | `internal/bootstrap` (`<feature>.go` + `app.go`) |
| Process entry / signals | `cmd/api/main.go` |
| Shared pure helper | small package under `internal/` (not `pkg/` unless public) |
