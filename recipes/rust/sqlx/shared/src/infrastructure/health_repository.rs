use std::time::Duration;

use crate::domain::HealthRepository;
use crate::error::ServiceError;
use crate::infrastructure::database::DatabasePool;

#[derive(Debug, Default, Clone)]
pub struct MemoryHealthRepository;

impl HealthRepository for MemoryHealthRepository {
    fn ping(&self, timeout: Duration) -> Result<bool, ServiceError> {
        if timeout.is_zero() {
            return Err(ServiceError::Timeout);
        }
        Ok(true)
    }
}

#[derive(Clone)]
pub struct SqlxHealthRepository {
    pool: DatabasePool,
}

impl SqlxHealthRepository {
    pub fn new(pool: DatabasePool) -> Self {
        Self { pool }
    }
}

impl HealthRepository for SqlxHealthRepository {
    fn ping(&self, timeout: Duration) -> Result<bool, ServiceError> {
        if timeout.is_zero() {
            return Err(ServiceError::Timeout);
        }
        let pool = self.pool.clone();
        if let Ok(handle) = tokio::runtime::Handle::try_current() {
            tokio::task::block_in_place(|| handle.block_on(pool.ping()))
        } else {
            let rt = tokio::runtime::Runtime::new()
                .map_err(|err| ServiceError::Internal(format!("runtime error: {err}")))?;
            rt.block_on(pool.ping())
        }
    }
}
