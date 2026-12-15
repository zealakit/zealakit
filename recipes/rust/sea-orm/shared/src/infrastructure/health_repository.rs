use std::time::Duration;

use sea_orm::DatabaseConnection;

use crate::domain::HealthRepository;
use crate::error::ServiceError;
use crate::infrastructure::database::ping_database;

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
pub struct SeaOrmHealthRepository {
    conn: DatabaseConnection,
}

impl SeaOrmHealthRepository {
    pub fn new(conn: DatabaseConnection) -> Self {
        Self { conn }
    }
}

impl HealthRepository for SeaOrmHealthRepository {
    fn ping(&self, timeout: Duration) -> Result<bool, ServiceError> {
        if timeout.is_zero() {
            return Err(ServiceError::Timeout);
        }
        let conn = self.conn.clone();
        if let Ok(handle) = tokio::runtime::Handle::try_current() {
            tokio::task::block_in_place(|| handle.block_on(ping_database(&conn)))
        } else {
            let rt = tokio::runtime::Runtime::new()
                .map_err(|err| ServiceError::Internal(format!("runtime error: {err}")))?;
            rt.block_on(ping_database(&conn))
        }
    }
}
