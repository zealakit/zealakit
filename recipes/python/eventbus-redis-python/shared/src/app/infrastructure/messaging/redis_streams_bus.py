import asyncio
from collections.abc import Awaitable, Callable
import contextlib
from datetime import datetime
import json
import os

from redis.asyncio import Redis
from redis.exceptions import ResponseError

from app.domain.events import DomainEvent, EventHandler


class RedisStreamsEventBus:
    def __init__(
        self,
        redis_url: str | None = None,
        group: str | None = None,
        consumer: str | None = None,
    ) -> None:
        self._client = Redis.from_url(
            redis_url or os.getenv("REDIS_URL", "redis://localhost:6379/0"),
            decode_responses=True,
        )
        self._group = group or os.getenv("EVENT_BUS_GROUP", "app-consumers")
        self._consumer = consumer or f"consumer-{os.getpid()}"
        self._tasks: set[asyncio.Task[None]] = set()
        self._closed = False

    async def publish(self, event: DomainEvent) -> None:
        encoded = json.dumps(
            {
                "id": event.id,
                "topic": event.topic,
                "occurred_at": event.occurred_at.isoformat(),
                "correlation_id": event.correlation_id,
                "payload": event.payload,
            }
        )
        await self._client.xadd(event.topic, {"payload": encoded})

    async def subscribe(
        self, topic: str, handler: EventHandler
    ) -> Callable[[], Awaitable[None]]:
        try:
            await self._client.xgroup_create(topic, self._group, id="0", mkstream=True)
        except ResponseError as exc:
            if "BUSYGROUP" not in str(exc):
                raise

        stop_event = asyncio.Event()

        async def _consume() -> None:
            while not stop_event.is_set() and not self._closed:
                try:
                    entries = await self._client.xreadgroup(
                        self._group,
                        self._consumer,
                        {topic: ">"},
                        count=10,
                        block=1000,
                    )
                except asyncio.CancelledError:
                    raise
                except Exception:
                    await asyncio.sleep(1.0)
                    continue
                if not entries:
                    continue
                for _, messages in entries:
                    for msg_id, fields in messages:
                        raw = fields.get("payload")
                        if not raw:
                            await self._client.xack(topic, self._group, msg_id)
                            continue
                        try:
                            data = json.loads(raw)
                            event = DomainEvent(
                                id=data["id"],
                                topic=data["topic"],
                                payload=data["payload"],
                                occurred_at=datetime.fromisoformat(data["occurred_at"]),
                                correlation_id=data.get("correlation_id"),
                            )
                            await handler(event)
                            await self._client.xack(topic, self._group, msg_id)
                        except asyncio.CancelledError:
                            raise
                        except Exception:
                            continue

        task = asyncio.create_task(_consume())
        self._tasks.add(task)
        task.add_done_callback(self._tasks.discard)

        async def unsubscribe() -> None:
            stop_event.set()
            task.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await task

        return unsubscribe

    async def close(self) -> None:
        self._closed = True
        for task in list(self._tasks):
            task.cancel()
        if self._tasks:
            await asyncio.gather(*self._tasks, return_exceptions=True)
        await self._client.aclose()
