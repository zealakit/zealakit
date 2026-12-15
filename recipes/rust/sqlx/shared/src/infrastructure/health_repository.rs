use std::time::Duration;

use crate::domain::{HealthRepository, PingFuture};
use crate::error::ServiceError;
use crate::infrastructure::database::DatabasePool;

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
    fn ping(&self, timeout: Duration) -> PingFuture<'_> {
        Box::pin(async move {
            if timeout.is_zero() {
                return Err(ServiceError::Timeout);
            }
            self.pool.ping().await
        })
    }
}
