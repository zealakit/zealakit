use std::collections::HashMap;
use std::sync::{Arc, RwLock};

use crate::domain::events::{DomainEvent, EventBus, EventFuture, EventHandler};

#[derive(Default)]
pub struct InProcessEventBus {
    handlers: RwLock<HashMap<String, Vec<Arc<EventHandler>>>>,
}

impl InProcessEventBus {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn subscribe(&self, topic: impl Into<String>, handler: EventHandler) {
        let mut guard = self.handlers.write().expect("event bus lock poisoned");
        guard.entry(topic.into()).or_default().push(Arc::new(handler));
    }
}

impl EventBus for InProcessEventBus {
    fn publish<'a>(&'a self, event: DomainEvent) -> EventFuture<'a> {
        let listeners = {
            let guard = self.handlers.read().expect("event bus lock poisoned");
            guard.get(&event.topic).cloned().unwrap_or_default()
        };
        Box::pin(async move {
            for listener in listeners {
                listener(event.clone()).await?;
            }
            Ok(())
        })
    }
}
