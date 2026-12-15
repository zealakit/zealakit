import asyncio
import json
import os

from fastapi import APIRouter, Request, WebSocket, WebSocketDisconnect, status
from fastapi.responses import StreamingResponse

router = APIRouter(tags=["realtime"])

MAX_WS_MESSAGE_BYTES = 64 * 1024


def _heartbeat_seconds() -> float:
    try:
        ms = int(os.getenv("REALTIME_HEARTBEAT_MS", "25000"))
    except ValueError:
        ms = 25000
    return max(1.0, ms / 1000.0)


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket) -> None:
    allowed_origins = [
        o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()
    ]
    origin = websocket.headers.get("origin")
    if origin and allowed_origins and origin not in allowed_origins:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    auth_header = websocket.headers.get("authorization", "")
    if not auth_header.startswith("Bearer ") or not auth_header[7:].strip():
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            if len(data.encode("utf-8")) > MAX_WS_MESSAGE_BYTES:
                await websocket.close(code=status.WS_1009_MESSAGE_TOO_BIG)
                return
            await websocket.send_text(data)
    except WebSocketDisconnect:
        return


@router.get("/events/stream")
async def sse_stream(request: Request) -> StreamingResponse:
    interval = _heartbeat_seconds()

    async def event_generator():
        yield f"event: connected\ndata: {json.dumps({'status': 'ok'})}\n\n"
        while not await request.is_disconnected():
            await asyncio.sleep(interval)
            if await request.is_disconnected():
                break
            yield "event: heartbeat\ndata: {\"status\": \"ok\"}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
