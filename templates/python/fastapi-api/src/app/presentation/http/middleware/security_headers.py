from collections.abc import Awaitable, Callable, MutableMapping
from typing import Any

Scope = MutableMapping[str, Any]
Message = MutableMapping[str, Any]
Receive = Callable[[], Awaitable[Message]]
Send = Callable[[Message], Awaitable[None]]
ASGIApp = Callable[[Scope, Receive, Send], Awaitable[None]]

_SECURITY_HEADERS: tuple[tuple[bytes, bytes], ...] = (
    (b"x-content-type-options", b"nosniff"),
    (b"x-frame-options", b"DENY"),
    (b"referrer-policy", b"no-referrer"),
    (b"cross-origin-opener-policy", b"same-origin"),
)
_STRIPPED_HEADERS: frozenset[bytes] = frozenset({b"server", b"x-powered-by"})


class SecurityHeadersMiddleware:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_security_headers(message: Message) -> None:
            if message["type"] == "http.response.start":
                raw_headers = list(message.get("headers", []))
                filtered = [(k, v) for k, v in raw_headers if k.lower() not in _STRIPPED_HEADERS]
                existing_names = {k.lower() for k, _ in filtered}
                for name, value in _SECURITY_HEADERS:
                    if name not in existing_names:
                        filtered.append((name, value))
                message["headers"] = filtered
            await send(message)

        await self.app(scope, receive, send_with_security_headers)
