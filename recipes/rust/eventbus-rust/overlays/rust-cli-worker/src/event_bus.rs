use std::collections::HashMap;
use std::sync::RwLock;

#[derive(Debug, Clone)]
pub struct WorkerEvent {
    pub id: String,
    pub topic: String,
    pub payload: Vec<u8>,
}

pub type WorkerEventHandler = Box<dyn Fn(&WorkerEvent) -> Result<(), String> + Send + Sync>;

#[derive(Default)]
pub struct SyncInProcessEventBus {
    handlers: RwLock<HashMap<String, Vec<WorkerEventHandler>>>,
}

impl SyncInProcessEventBus {
    pub fn subscribe(&self, topic: impl Into<String>, handler: WorkerEventHandler) {
        let mut guard = self.handlers.write().expect("worker bus lock poisoned");
        guard.entry(topic.into()).or_default().push(handler);
    }

    pub fn publish(&self, event: &WorkerEvent) -> Result<(), String> {
        let guard = self.handlers.read().expect("worker bus lock poisoned");
        if let Some(listeners) = guard.get(&event.topic) {
            for handler in listeners {
                handler(event)?;
            }
        }
        Ok(())
    }
}
