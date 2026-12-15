# Design Patterns — Full Reference Catalog

Complete lookup for all **23 Gang of Four (GoF)** patterns plus **Backend Architecture Patterns**, tagged by Zealakit tier:

- **Tier A (`Foundational Default`)**: Apply by default whenever the technical role exists.
- **Tier B (`Situational`)**: Apply only when concrete codebase pressure and business context justify it.
- **Tier B (`Rare / High Overengineering Risk`)**: Reject by default unless a narrow, verified need exists.

---

## 1. Creational Patterns (GoF — 5)

| Pattern | Tier | Use When | Avoid When | Minimal Repo-Aligned Example |
| :-- | :-- | :-- | :-- | :-- |
| **Singleton** | **Foundational Default (Tier A)** | Shared infra clients (DB pool, Redis, logger, config, HTTP/fetcher client) or DI-managed stateless services | Storing mutable per-request user state in module globals | `export const db = createDbPool(env.DATABASE_URL)` or NestJS `@Injectable()` default singleton |
| **Factory Method** | **Foundational Default (Tier A)** | Creating one of several concrete implementations from config/runtime key without exposing instantiation details | Only 1 implementation exists | `createStorageAdapter(config.driver)` returning `s3` or `local` adapter |
| **Builder** | **Situational (Tier B)** | Constructing complex objects with many optional/validated steps (query builders, PDF/email payloads) | Simple objects where a typed options parameter `{ ... }` suffices | `buildExportJob().withFilter(...).withFormat("csv").build()` |
| **Abstract Factory** | **Rare / High Overengineering Risk (Tier B)** | Coordinating families of mutually dependent products (e.g., multi-tenant driver suites that must match) | Single product variants where a plain Factory or Strategy map works | `type CloudSuite = { storage: StoragePort; queue: QueuePort }` |
| **Prototype** | **Rare / High Overengineering Risk (Tier B)** | Cloning expensive pre-computed templates/graphs faster than constructing from scratch | Standard DTOs/records where `structuredClone` or object spread `{ ...obj }` is clear | `cloneWorkflowTemplate(baseGraph)` |

---

## 2. Structural Patterns (GoF — 7)

| Pattern | Tier | Use When | Avoid When | Minimal Repo-Aligned Example |
| :-- | :-- | :-- | :-- | :-- |
| **Adapter** | **Foundational Default (Tier A)** | Wrapping third-party libraries (`components/ui`, `utils/index.ts`, `fetcher/`, payment/email SDKs) behind domain interfaces | Wrapping trivial built-in language primitives with zero indirection value | `utils/common.ts` wrapping external helpers behind neutral project functions |
| **Facade** | **Foundational Default (Tier A)** | Exposing a clean single entry point over a multi-step subsystem or module barrel (`utils/index.ts`) | Hiding errors or creating a "god facade" that couples unrelated domains | `billingFacade.checkout(orderId)` orchestrating price, tax, and charge |
| **Decorator** | **Situational (Tier B)** | Composing cross-cutting behavior (caching, retry, timing, auth) around a shared port without subclassing | Static behavior that belongs directly in middleware or a single helper | `withRetry(withLogging(httpFetcher))` |
| **Proxy** | **Situational (Tier B)** | Lazy initialization, access control, rate-limit guard, or transparent remote stubbing | Direct calls when no interception/laziness is needed | Rate-limiting proxy around an external AI/LLM client |
| **Composite** | **Situational (Tier B)** | Uniformly traversing recursive tree structures (menus, org trees, AST/rule expressions) | Flat lists or 2-level parent/child data | Recursive permission or folder tree evaluator |
| **Bridge** | **Rare / High Overengineering Risk (Tier B)** | Decoupling two independently varying dimensions (e.g., `NotificationType` × `DeliveryChannel`) | Fewer than 2×2 combinations | `Notification` accepting a `ChannelPort` |
| **Flyweight** | **Rare / High Overengineering Risk (Tier B)** | Memory pressure from tens of thousands of identical immutable objects verified by profiling | Normal CRUD/SaaS apps with standard memory usage | Shared glyph/tile metadata table in canvas/editor engines |

---

## 3. Behavioral Patterns (GoF — 11)

| Pattern | Tier | Use When | Avoid When | Minimal Repo-Aligned Example |
| :-- | :-- | :-- | :-- | :-- |
| **Strategy** | **Foundational Default (Tier A)** | 2–3+ interchangeable algorithms/handlers (pricing rules, auth providers, exporters) | Single algorithm with minor boolean flag | `const exporters: Record<Format, ExportFn> = { csv, json }` |
| **Observer** | **Situational (Tier B)** | Decoupling domain events from multiple independent side effects (audit log, metrics, webhook) | Single direct call where explicit control flow is clearer | Typed `eventBus.emit("order.paid", payload)` |
| **State** | **Situational (Tier B)** | Multi-state entity lifecycles with strict transitions and guards (orders, jobs, approvals) | Simple boolean toggles or 2-state flags (`active`/`archived`) | Discriminated union + transition map `(state, event) -> nextState` |
| **Command** | **Situational (Tier B)** | Queued/deferred actions, audit trails, or undo/redo stacks | Direct synchronous service/use-case functions | `{ type: "RefundOrder", orderId, reason }` queued to worker |
| **Chain of Responsibility** | **Situational (Tier B)** | Ordered validation/middleware pipelines where handlers can short-circuit or pass through | Fixed 2-step check | HTTP auth -> rate-limit -> tenant-context middleware chain |
| **Template Method** | **Situational (Tier B)** | Fixed multi-step workflow with swappable hook steps (prefer higher-order functions over inheritance) | Simple composition of pure functions | `runImportPipeline(parseRow, validateRow, saveRows)` |
| **Iterator** | **Situational (Tier B)** | Streaming large datasets / cursor pagination without loading all rows into memory | Small in-memory arrays | `async function* paginateUsers(cursor)` |
| **Mediator** | **Rare / High Overengineering Risk (Tier B)** | Coordinating complex many-to-many interactions between UI widgets or workflows | Direct parent-child props or simple store | Form wizard coordinator managing interdependent fields |
| **Memento** | **Rare / High Overengineering Risk (Tier B)** | Snapshots for undo/rollback of rich in-memory editor state | Standard DB-persisted entities | Document editor history stack |
| **Visitor** | **Rare / High Overengineering Risk (Tier B)** | Adding many operations over a stable AST/node union without modifying node types | Node types change frequently | AST/rule-tree serializer & linter passes |
| **Interpreter** | **Rare / High Overengineering Risk (Tier B)** | Evaluating a custom DSL/filter grammar | Standard JSON config or SQL/ORM queries suffice | Custom search query parser (`status:open tag:urgent`) |

---

## 4. Backend Architecture Patterns

| Pattern | Tier | Use When | Avoid When | Minimal Repo-Aligned Example |
| :-- | :-- | :-- | :-- | :-- |
| **Repository** | **Foundational Default (Tier A)** | Isolating SQL/ORM queries (`drizzle-orm`, `prisma`, `sqlalchemy`, `sqlc`) from domain/service logic | Trivial read-only scripts with no domain layer | `OrderRepository` returning domain `Order` types |
| **DTO / Anti-Corruption Layer** | **Foundational Default (Tier A)** | Validating external request payloads and translating external webhook/API schemas into internal domain types | Internal helper calls within the same module | `zod`/`valibot` schema + `toDomainOrder(apiPayload)` |
| **Unit of Work** | **Situational (Tier B)** | Multiple repository writes must commit or roll back atomically in one DB transaction | Single-table insert/update | `db.transaction(async (tx) => { ... })` |
| **Idempotency Key** | **Situational (Tier B)** | Payment, webhook, or retry-prone mutation endpoints where duplicate requests must not double-apply | Safe `GET`/read endpoints or naturally idempotent `PUT` | `idempotency_keys` table checked inside DB transaction |
| **Circuit Breaker / Retry with Backoff** | **Situational (Tier B)** | Calling flaky/slow external HTTP APIs where cascading timeouts threaten availability | Local DB calls or internal in-process calls | Bounded timeout + exponential backoff + fallback response |
| **Lightweight CQRS** | **Situational (Tier B)** | Read queries need denormalized joins/projections distinct from write-side domain validation | Standard CRUD where one service/repository is clear | Separate `readOrdersSummary()` query from `placeOrder()` command |
| **Transactional Outbox** | **Rare / High Overengineering Risk (Tier B)** | Multi-service / message-broker architecture requiring atomic DB write + event publish | Single-database Modular Monolith with no external broker | `outbox_events` table written in same TX as domain row, polled by worker |
