from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable, Protocol


@dataclass(slots=True, frozen=True)
class DomainEvent:
    id: str
    topic: str
    payload: Any
    occurred_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    correlation_id: str | None = None


EventHandler = Callable[[DomainEvent], Awaitable[None]]


class EventBus(Protocol):
    async def publish(self, event: DomainEvent) -> None: ...

    async def subscribe(
        self, topic: str, handler: EventHandler
    ) -> Callable[[], Awaitable[None]]: ...
