# DI tokens and feature modules

## Token definition (application)

```typescript
// application/orders/tokens/orders.tokens.ts
export const ORDERS_TOKENS = {
  ORDER_REPOSITORY: Symbol.for("orders.OrderRepository"),
} as const;
```

Rules:

- One token map per feature (`<FEATURE>_TOKENS`).
- Use `Symbol.for("feature.PortName")` for stable keys across bundles.
- Never import adapter classes in the tokens file.

## Handler injection

```typescript
@Injectable()
export class CreateItemHandler {
  constructor(
    @Inject(ORDERS_TOKENS.ORDER_REPOSITORY)
    private readonly itemRepository: ItemRepositoryPort,
  ) {}
}
```

Type the parameter as the **port** (`ItemRepositoryPort` / `ItemRepository`), not the adapter.

## Binding (bootstrap)

```typescript
// bootstrap/modules/orders.module.ts
import { CreateOrderHandler } from "@/application/orders/handlers/create-order.handler.js";
import { ORDERS_TOKENS } from "@/application/orders/tokens/orders.tokens.js";
import { OrderRepositoryAdapter } from "@/infrastructure/persistence/orders/order.repository.adapter.js";
import { OrdersController } from "@/presentation/http/api/v1/orders/orders.controller.js";

@Module({
  controllers: [OrdersController],
  providers: [
    CreateOrderHandler,
    {
      provide: ORDERS_TOKENS.ORDER_REPOSITORY,
      useClass: OrderRepositoryAdapter,
    },
  ],
  exports: [ORDERS_TOKENS.ORDER_REPOSITORY],
})
export class OrdersModule {}
```

Only `bootstrap/modules/*` (and `app.module.ts`) should know both the token and the concrete adapter.

## App composition

```typescript
// bootstrap/app.module.ts
@Module({
  imports: [OrdersModule, BillingModule],
})
export class AppModule {}
```

## Port re-export

Domain owns the repository interface. Application re-exports for the use-case boundary:

```typescript
// application/orders/ports/output/order.repository.port.ts
import type { OrderRepository } from "@/domain/orders/repositories/order.repository.js";

export type OrderRepositoryPort = OrderRepository;
```

## Swapping ORM

1. Keep `OrderRepository` / `ORDERS_TOKENS.ORDER_REPOSITORY` unchanged.
2. Replace or rewrite `OrderRepositoryAdapter` internals (TypeORM, MikroORM, …).
3. Update only the `useClass` (or `useFactory`) binding in `orders.module.ts`.
