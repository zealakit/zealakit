use std::time::Duration;

use crate::core::TaskStore;

pub struct LocalConfigAdapter;

impl TaskStore for LocalConfigAdapter {
    fn load_summary(&self, target: &str, timeout: Duration) -> Result<String, String> {
        if timeout.is_zero() {
            return Err("timeout must be > 0".to_owned());
        }
        Ok(format!("processed target={target}"))
    }
}
