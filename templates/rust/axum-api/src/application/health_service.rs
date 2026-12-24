use std::sync::Arc;
use std::time::Duration;

use crate::config::DatabaseKind;
use crate::domain::{HealthReport, HealthRepository};
use crate::error::ServiceError;

#[derive(Clone)]
pub struct HealthService {
    service_name: String,
    database_kind: DatabaseKind,
    timeout: Duration,
    repo: Arc<dyn HealthRepository>,
}

impl HealthService {
    pub fn new(
        service_name: impl Into<String>,
        database_kind: DatabaseKind,
        timeout: Duration,
        repo: Arc<dyn HealthRepository>,
    ) -> Self {
        Self {
            service_name: service_name.into(),
            database_kind,
            timeout,
            repo,
        }
    }

    pub async fn check(&self) -> Result<HealthReport, ServiceError> {
        let ping_ok = match tokio::time::timeout(self.timeout, self.repo.ping(self.timeout)).await {
            Ok(res) => res?,
            Err(_) => return Err(ServiceError::Timeout),
        };
        if !ping_ok {
            return Err(ServiceError::NotFound("health".to_owned()));
        }

        let database = match self.database_kind {
            DatabaseKind::Sqlite => "sqlite",
            DatabaseKind::Postgres => "postgres",
        };

        Ok(HealthReport {
            status: "ok",
            service: self.service_name.clone(),
            database,
        })
    }
}
