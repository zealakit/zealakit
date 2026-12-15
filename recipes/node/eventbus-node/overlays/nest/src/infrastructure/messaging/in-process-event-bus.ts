import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import type {
  DomainEvent,
  EventBusPort,
  EventHandler,
  EventSubscription,
} from "../../domain/events/event-bus.port.js";

@Injectable()
export class InProcessEventBus implements EventBusPort, OnModuleDestroy {
  private readonly handlers = new Map<string, Set<EventHandler>>();

  async publish<TPayload>(event: DomainEvent<TPayload>): Promise<void> {
    const subscribers = this.handlers.get(event.topic);
    if (!subscribers || subscribers.size === 0) return;
    for (const handler of [...subscribers]) {
      await handler(event);
    }
  }

  async subscribe<TPayload>(
    topic: string,
    handler: EventHandler<TPayload>,
  ): Promise<EventSubscription> {
    const set = this.handlers.get(topic) ?? new Set<EventHandler>();
    const wrapped = handler as EventHandler;
    set.add(wrapped);
    this.handlers.set(topic, set);
    return {
      unsubscribe: () => {
        set.delete(wrapped);
        if (set.size === 0) this.handlers.delete(topic);
      },
    };
  }

  onModuleDestroy(): void {
    this.handlers.clear();
  }
}
