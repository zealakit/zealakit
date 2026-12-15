use std::time::Duration;

use crate::domain::{HealthRepository, PingFuture};
use crate::error::ServiceError;

#[derive(Debug, Default, Clone)]
pub struct MemoryHealthRepository;

impl HealthRepository for MemoryHealthRepository {
    fn ping(&self, timeout: Duration) -> PingFuture<'_> {
        Box::pin(async move {
            if timeout.is_zero() {
                return Err(ServiceError::Timeout);
            }
            Ok(true)
        })
    }
}
