import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { Redis } from "ioredis";
import type {
  DomainEvent,
  EventBusPort,
  EventHandler,
  EventSubscription,
} from "../../domain/events/event-bus.port.js";

@Injectable()
export class RedisStreamsEventBus implements EventBusPort, OnModuleDestroy {
  private readonly logger = new Logger(RedisStreamsEventBus.name);
  private readonly client: Redis;
  private readonly group: string;
  private readonly consumer: string;
  private readonly readers = new Set<Redis>();
  private closed = false;

  constructor() {
    const url = process.env.REDIS_URL ?? "redis://localhost:6379/0";
    this.group = process.env.EVENT_BUS_GROUP ?? "app-consumers";
    this.consumer = `consumer-${process.pid}`;
    this.client = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 3 });
    this.client.on("error", (err) => {
      this.logger.warn(`Redis client error: ${String(err)}`);
    });
  }

  private findPayloadField(fields: readonly string[]): string | undefined {
    for (let i = 0; i + 1 < fields.length; i += 2) {
      if (fields[i] === "payload") return fields[i + 1];
    }
    return undefined;
  }

  async publish<TPayload>(event: DomainEvent<TPayload>): Promise<void> {
    if (this.client.status === "wait") {
      await this.client.connect();
    }
    await this.client.xadd(event.topic, "*", "payload", JSON.stringify(event));
  }

  async subscribe<TPayload>(
    topic: string,
    handler: EventHandler<TPayload>,
  ): Promise<EventSubscription> {
    if (this.client.status === "wait") {
      await this.client.connect();
    }
    try {
      await this.client.xgroup("CREATE", topic, this.group, "0", "MKSTREAM");
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (!msg.includes("BUSYGROUP")) throw error;
    }

    let active = true;
    const reader = this.client.duplicate();
    reader.on("error", (err) => {
      this.logger.warn(`Redis reader error on ${topic}: ${String(err)}`);
    });
    this.readers.add(reader);

    const loopPromise = (async () => {
      while (active && !this.closed) {
        try {
          const res = await reader.xreadgroup(
            "GROUP",
            this.group,
            this.consumer,
            "COUNT",
            10,
            "BLOCK",
            1000,
            "STREAMS",
            topic,
            ">",
          );
          if (!res) continue;
          for (const [, entries] of res as Array<[string, Array<[string, string[]]>]>) {
            for (const [entryId, fields] of entries) {
              try {
                const raw = this.findPayloadField(fields);
                if (!raw) {
                  await this.client.xack(topic, this.group, entryId);
                  continue;
                }
                const event = JSON.parse(raw) as DomainEvent<TPayload>;
                await handler(event);
                await this.client.xack(topic, this.group, entryId);
              } catch (entryError) {
                this.logger.warn(
                  `Failed processing Redis entry ${entryId} on ${topic}: ${String(entryError)}`,
                );
              }
            }
          }
        } catch (error) {
          if (active && !this.closed) {
            this.logger.warn(`Redis stream read error on ${topic}: ${String(error)}`);
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
        }
      }
      this.readers.delete(reader);
      reader.disconnect();
    })();

    return {
      unsubscribe: async () => {
        active = false;
        this.readers.delete(reader);
        reader.disconnect();
        await loopPromise.catch(() => {});
      },
    };
  }

  async onModuleDestroy(): Promise<void> {
    this.closed = true;
    for (const reader of this.readers) {
      reader.disconnect();
    }
    this.readers.clear();
    await this.client.quit().catch(() => {});
  }
}
