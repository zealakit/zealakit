use std::time::Duration;

use crate::core::{execute_job, TaskStatus, TaskStore};

pub const DEFAULT_TIMEOUT: Duration = Duration::from_secs(10);

pub fn run_cli<S: TaskStore>(args: &[String], store: &S) -> Result<String, String> {
    let target = args.first().map(String::as_str).unwrap_or("default");
    match execute_job(store, target, false, DEFAULT_TIMEOUT)? {
        TaskStatus::Completed(msg) => Ok(msg),
        TaskStatus::Cancelled => Ok("cancelled".to_owned()),
    }
}
