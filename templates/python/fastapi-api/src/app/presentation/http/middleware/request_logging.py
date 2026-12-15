import logging
import re
import time
import uuid

from starlette.types import ASGIApp, Message, Receive, Scope, Send

logger = logging.getLogger("app.http.access")
REQUEST_ID_HEADER = "x-request-id"
_SAFE_REQUEST_ID_RE = re.compile(r"^[a-zA-Z0-9._-]{1,128}$")


def _resolve_request_id(headers: list[tuple[bytes, bytes]]) -> str:
    for raw_name, raw_value in headers:
        if raw_name.lower() == b"x-request-id":
            candidate = raw_value.decode("latin-1").strip()
            if _SAFE_REQUEST_ID_RE.match(candidate):
                return candidate
            break
    return str(uuid.uuid4())


class RequestLoggingMiddleware:
    """Pure ASGI middleware: sanitizes/attaches X-Request-ID and logs latency without buffering."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers: list[tuple[bytes, bytes]] = list(scope.get("headers", []))
        request_id = _resolve_request_id(headers)
        state = scope.setdefault("state", {})
        if isinstance(state, dict):
            state["request_id"] = request_id

        method = scope.get("method", "UNKNOWN")
        path = scope.get("path", "/")
        started_at = time.perf_counter()
        status_code = 500

        async def send_wrapper(message: Message) -> None:
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = int(message.get("status", 200))
                raw_headers = list(message.get("headers", []))
                raw_headers = [
                    (k, v) for k, v in raw_headers if k.lower() != b"x-request-id"
                ]
                raw_headers.append((b"x-request-id", request_id.encode("ascii")))
                message = {**message, "headers": raw_headers}
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        finally:
            duration_ms = round((time.perf_counter() - started_at) * 1000, 2)
            logger.info(
                "%s %s %s (%.2fms) [%s]",
                method,
                path,
                status_code,
                duration_ms,
                request_id,
            )
