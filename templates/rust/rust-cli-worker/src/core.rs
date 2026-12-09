use std::time::Duration;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TaskStatus {
    Completed(String),
    Cancelled,
}

pub trait TaskStore {
    fn load_summary(&self, target: &str, timeout: Duration) -> Result<String, String>;
}

pub fn execute_job<S: TaskStore>(
    store: &S,
    target: &str,
    cancelled: bool,
    timeout: Duration,
) -> Result<TaskStatus, String> {
    if cancelled {
        return Ok(TaskStatus::Cancelled);
    }
    let summary = store.load_summary(target, timeout)?;
    Ok(TaskStatus::Completed(summary))
}
