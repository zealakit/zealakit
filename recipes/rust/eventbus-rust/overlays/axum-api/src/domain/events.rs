use std::future::Future;
use std::pin::Pin;

#[derive(Debug, Clone)]
pub struct DomainEvent {
    pub id: String,
    pub topic: String,
    pub occurred_at: String,
    pub correlation_id: Option<String>,
    pub payload: Vec<u8>,
}

pub type EventFuture<'a> = Pin<Box<dyn Future<Output = Result<(), String>> + Send + 'a>>;
pub type EventHandler = Box<dyn Fn(DomainEvent) -> EventFuture<'static> + Send + Sync>;

pub trait EventBus: Send + Sync {
    fn publish<'a>(&'a self, event: DomainEvent) -> EventFuture<'a>;
}
