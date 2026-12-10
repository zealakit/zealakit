# Composition root

## Port tokens (application)

```typescript
// application/<feature>/tokens/<feature>.tokens.ts
export const ORDERS_TOKENS = {
  ORDER_REPOSITORY: Symbol.for("orders.OrderRepository"),
} as const;
```

Rules:

- One token map per feature (`<FEATURE>_TOKENS`).
- Use `Symbol.for("feature.PortName")` for stable documentation keys.
- Never import adapter classes in the tokens file.
- Hono does not inject by token — tokens document the port; factories pass concrete deps.

## Handler construction

```typescript
export class CreateItemHandler {
  constructor(private readonly itemRepository: ItemRepositoryPort) {}
}
```

Type the parameter as the **port** (`ItemRepositoryPort` / `ItemRepository`), not the adapter.

## Binding (bootstrap)

```typescript
// bootstrap/modules/orders.ts
export function createOrdersModule() {
  const orderRepository = new OrderRepositoryAdapter();
  const createOrderHandler = new CreateOrderHandler(orderRepository);
  return { createOrderHandler };
}
```

Only `bootstrap/modules/*` (and `container.ts` / `create-app.ts`) should know both the port and the concrete adapter.

## App composition

```typescript
// bootstrap/container.ts
export function createContainer(): AppContainer {
  return {
    orders: createOrdersModule(),
  };
}

// bootstrap/create-app.ts
app.route("/api/v1/orders", createOrdersRoutes(container.orders));
```

## Port re-export

Domain owns the repository interface. Application re-exports for the use-case boundary:

```typescript
// application/orders/ports/output/order.repository.port.ts
import type { OrderRepository } from "@/domain/orders/repositories/order.repository.js";

export type OrderRepositoryPort = OrderRepository;
```

## Swapping ORM

1. Keep `ItemRepository` / handler constructor unchanged.
2. Replace or rewrite `ItemRepositoryAdapter` internals (TypeORM, MikroORM, Drizzle, …).
3. Update only the `new Adapter(...)` call in `bootstrap/modules/<feature>.ts`.
