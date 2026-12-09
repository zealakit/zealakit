use std::time::Duration;

use crate::error::ServiceError;

pub const DEFAULT_CLIENT_TIMEOUT: Duration = Duration::from_secs(5);

pub trait HealthRepository {
    fn ping(&self, timeout: Duration) -> Result<bool, ServiceError>;
}

pub struct MemoryHealthRepository;

impl HealthRepository for MemoryHealthRepository {
    fn ping(&self, timeout: Duration) -> Result<bool, ServiceError> {
        if timeout.is_zero() {
            return Err(ServiceError::Timeout);
        }
        Ok(true)
    }
}
