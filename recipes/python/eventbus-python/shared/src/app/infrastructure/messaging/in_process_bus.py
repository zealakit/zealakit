from collections import defaultdict
from collections.abc import Awaitable, Callable

from app.domain.events import DomainEvent, EventHandler


class InProcessEventBus:
    def __init__(self) -> None:
        self._subscribers: dict[str, list[EventHandler]] = defaultdict(list)

    async def publish(self, event: DomainEvent) -> None:
        for handler in list(self._subscribers.get(event.topic, ())):
            await handler(event)

    async def subscribe(
        self, topic: str, handler: EventHandler
    ) -> Callable[[], Awaitable[None]]:
        self._subscribers[topic].append(handler)

        async def unsubscribe() -> None:
            handlers = self._subscribers.get(topic)
            if handlers and handler in handlers:
                handlers.remove(handler)

        return unsubscribe
