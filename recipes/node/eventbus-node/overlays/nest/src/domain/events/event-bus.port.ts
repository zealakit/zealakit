export type DomainEvent<TPayload = unknown> = {
  id: string;
  topic: string;
  occurredAt: string;
  correlationId?: string;
  payload: TPayload;
};

export type EventHandler<TPayload = unknown> = (event: DomainEvent<TPayload>) => Promise<void> | void;

export type EventSubscription = {
  unsubscribe: () => Promise<void> | void;
};

export const EVENT_BUS_PORT = Symbol.for("zealakit.port.event_bus");

export type EventBusPort = {
  publish: <TPayload>(event: DomainEvent<TPayload>) => Promise<void>;
  subscribe: <TPayload>(
    topic: string,
    handler: EventHandler<TPayload>,
  ) => Promise<EventSubscription>;
};
