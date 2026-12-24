use redis::AsyncCommands;

use crate::domain::events::{DomainEvent, EventBus, EventFuture};

pub struct RedisStreamsEventBus {
    conn: redis::aio::MultiplexedConnection,
}

impl RedisStreamsEventBus {
    pub async fn from_env() -> Result<Self, String> {
        let url =
            std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://localhost:6379/0".to_owned());
        let client = redis::Client::open(url).map_err(|err| err.to_string())?;
        let conn = client
            .get_multiplexed_async_connection()
            .await
            .map_err(|err| err.to_string())?;
        Ok(Self { conn })
    }
}

impl EventBus for RedisStreamsEventBus {
    fn publish<'a>(&'a self, event: DomainEvent) -> EventFuture<'a> {
        Box::pin(async move {
            let mut conn = self.conn.clone();
            let correlation = event.correlation_id.unwrap_or_default();
            let _: String = conn
                .xadd(
                    &event.topic,
                    "*",
                    &[
                        ("id", event.id.as_bytes()),
                        ("occurred_at", event.occurred_at.as_bytes()),
                        ("correlation_id", correlation.as_bytes()),
                        ("payload", event.payload.as_slice()),
                    ],
                )
                .await
                .map_err(|err| err.to_string())?;
            Ok(())
        })
    }
}
