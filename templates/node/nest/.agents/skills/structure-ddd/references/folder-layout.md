# Folder layout

Canonical `src/` tree for this repository (layer → feature).

```text
src/
├── application/
│   └── <feature>/
│       ├── commands/
│       ├── queries/
│       ├── handlers/
│       ├── dtos/
│       ├── mappers/
│       ├── tokens/
│       └── ports/
│           ├── input/
│           └── output/
├── bootstrap/
│   ├── main.ts
│   ├── app.module.ts
│   └── modules/
│       └── <feature>.module.ts
├── domain/
│   └── <feature>/
│       ├── aggregates/
│       ├── entities/
│       ├── value-objects/
│       ├── events/
│       └── repositories/             # ports (types)
├── infrastructure/
│   ├── persistence/
│   │   └── <feature>/
│   │       ├── entities/             # ORM/persistence models
│   │       ├── mappers/
│   │       └── *.repository.adapter.ts
│   ├── cache/redis/
│   ├── messaging/rabbitmq/
│   ├── http-clients/external-provider/   # ACL — vendor name here, not in domain
│   └── security/crypto/
├── presentation/
│   └── http/
│       ├── health.controller.ts
│       ├── api/v1/<feature>/{dto,docs,<feature>.controller.ts}
│       ├── webhooks/
│       ├── guards/
│       ├── interceptors/
│       ├── pipes/
│       └── filters/
└── shared/
    ├── constants/
    ├── types/
    └── utils/
```

## Where does X go?

| You are adding… | Put it in… |
| --- | --- |
| Invariant / factory on a business object | `domain/<f>/aggregates/` or `entities/` |
| Typed ID / money / email wrapper | `domain/<f>/value-objects/` |
| Something that happened in the domain | `domain/<f>/events/` |
| “Save/load aggregate” contract | `domain/<f>/repositories/` + `application/<f>/ports/output/` |
| Use-case orchestration | `application/<f>/handlers/` |
| Intent from UI/API | `application/<f>/commands/` or `queries/` |
| Nest `Symbol` injection token | `application/<f>/tokens/` |
| REST controller / HTTP DTO | `presentation/http/api/v1/<f>/` |
| DB row model + repository impl | `infrastructure/persistence/<f>/` |
| Redis / Rabbit / 3rd-party HTTP | matching `infrastructure/*` folder |
| Nest module wiring | `bootstrap/modules/<f>.module.ts` |
| Pure helper with no policy | `shared/` |

## Empty directories

Create optional folders (`infrastructure/messaging/`, `infrastructure/cache/`, `presentation/grpc/`, `presentation/graphql/`, `presentation/realtime/`) only when needed or installed via opt-in protocol recipes (never commit empty `.gitkeep` stub folders).
