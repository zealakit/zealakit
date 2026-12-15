pub struct RedisStreamsWorkerClient {
    pub redis_url: String,
    pub group: String,
}

impl RedisStreamsWorkerClient {
    pub fn from_env() -> Self {
        Self {
            redis_url: std::env::var("REDIS_URL")
                .unwrap_or_else(|_| "redis://localhost:6379/0".to_owned()),
            group: std::env::var("EVENT_BUS_GROUP").unwrap_or_else(|_| "app-consumers".to_owned()),
        }
    }
}
