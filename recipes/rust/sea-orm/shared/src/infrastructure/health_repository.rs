use std::time::Duration;

use sea_orm::DatabaseConnection;

use crate::domain::{HealthRepository, PingFuture};
use crate::error::ServiceError;
use crate::infrastructure::database::ping_database;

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
pub struct SeaOrmHealthRepository {
    conn: DatabaseConnection,
}

impl SeaOrmHealthRepository {
    pub fn new(conn: DatabaseConnection) -> Self {
        Self { conn }
    }
}

impl HealthRepository for SeaOrmHealthRepository {
    fn ping(&self, timeout: Duration) -> PingFuture<'_> {
        Box::pin(async move {
            if timeout.is_zero() {
                return Err(ServiceError::Timeout);
            }
            ping_database(&self.conn).await
        })
    }
}
