use std::convert::Infallible;
use std::time::Duration;

use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::response::sse::{Event, Sse};
use axum::response::IntoResponse;

/// Reads heartbeat interval from `REALTIME_HEARTBEAT_MS` with a 25s default (min 1s).
pub fn heartbeat_interval() -> Duration {
    let ms = std::env::var("REALTIME_HEARTBEAT_MS")
        .ok()
        .and_then(|v| v.parse::<u64>().ok())
        .filter(|&v| v >= 1_000)
        .unwrap_or(25_000);
    Duration::from_millis(ms)
}

/// WebSocket upgrade handler (`GET /ws`).
pub async fn ws_handler(ws: WebSocketUpgrade) -> impl IntoResponse {
    ws.on_upgrade(handle_socket)
}

async fn handle_socket(mut socket: WebSocket) {
    let interval_dur = heartbeat_interval();
    let mut interval = tokio::time::interval_at(
        tokio::time::Instant::now() + interval_dur,
        interval_dur,
    );

    loop {
        tokio::select! {
            _ = interval.tick() => {
                if socket.send(Message::Ping(Vec::new().into())).await.is_err() {
                    break;
                }
            }
            maybe_msg = socket.recv() => {
                match maybe_msg {
                    Some(Ok(Message::Text(text))) => {
                        if socket.send(Message::Text(text)).await.is_err() {
                            break;
                        }
                    }
                    Some(Ok(Message::Close(_))) | None | Some(Err(_)) => break,
                    Some(Ok(_)) => {}
                }
            }
        }
    }
}

/// Server-Sent Events handler (`GET /events`) with clean disconnect cancellation.
pub async fn sse_handler() -> Sse<impl tokio_stream::Stream<Item = Result<Event, Infallible>>> {
    let interval_dur = heartbeat_interval();
    let stream = async_stream_channel(interval_dur);
    Sse::new(stream)
}

fn async_stream_channel(
    interval_dur: Duration,
) -> tokio_stream::wrappers::ReceiverStream<Result<Event, Infallible>> {
    let (tx, rx) = tokio::sync::mpsc::channel(8);
    tokio::spawn(async move {
        if tx.send(Ok(Event::default().event("ready").data("connected"))).await.is_err() {
            return;
        }
        let mut ticker = tokio::time::interval_at(
            tokio::time::Instant::now() + interval_dur,
            interval_dur,
        );
        loop {
            tokio::select! {
                _ = tx.closed() => break,
                _ = ticker.tick() => {
                    if tx.send(Ok(Event::default().event("heartbeat").data("ok"))).await.is_err() {
                        break;
                    }
                }
            }
        }
    });
    tokio_stream::wrappers::ReceiverStream::new(rx)
}
