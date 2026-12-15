use redis::AsyncCommands;

use crate::domain::events::{DomainEvent, EventBus, EventFuture};

pub struct RedisStreamsEventBus {
    client: redis::Client,
}

impl RedisStreamsEventBus {
    pub fn from_env() -> Result<Self, String> {
        let url = std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://localhost:6379/0".to_owned());
        let client = redis::Client::open(url).map_err(|err| err.to_string())?;
        Ok(Self { client })
    }
}

impl EventBus for RedisStreamsEventBus {
    fn publish<'a>(&'a self, event: DomainEvent) -> EventFuture<'a> {
        Box::pin(async move {
            let mut conn = self
                .client
                .get_multiplexed_async_connection()
                .await
                .map_err(|err| err.to_string())?;
            let _: String = conn
                .xadd(
                    &event.topic,
                    "*",
                    &[
                        ("id", event.id.as_str()),
                        ("occurred_at", event.occurred_at.as_str()),
                    ],
                )
                .await
                .map_err(|err| err.to_string())?;
            Ok(())
        })
    }
}
