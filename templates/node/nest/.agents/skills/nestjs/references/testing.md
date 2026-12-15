# Testing

## Do

- Unit: `Test.createTestingModule` — mock **ports**, not Nest internals
- E2E: Supertest against a real (or test) app module; assert HTTP contracts
- Share app bootstrap wiring (`configureApp(app)` or `APP_*` DI providers) since `TestingModule` does not execute `main.ts`
- Register overridable global guards via `useExisting` (`APP_GUARD` with `useClass` cannot be overridden via `.overrideGuard()`)
- Initialize test apps without binding real ports (`app.init()` + Supertest on `app.getHttpServer()`, closing in `afterAll`) and isolate test databases per test file for parallel runs
- Inject clocks instead of sleeping; lower password-hasher cost in tests while keeping one real auth flow test
- Replace infrastructure adapters with fakes at the module boundary
- Cover auth failures, validation errors, and happy path per use case

## Don't

- Hit real DBs/queues in unit tests
- Assert on private Nest wiring details
- Share mutable module state across tests without reset
