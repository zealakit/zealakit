use std::path::Path;
use std::str::FromStr;
use std::time::Duration;

use sqlx::postgres::PgPoolOptions;
use sqlx::sqlite::{SqliteConnectOptions, SqlitePoolOptions};
use sqlx::{PgPool, SqlitePool};

use crate::error::ServiceError;

#[derive(Clone)]
pub enum DatabasePool {
    Postgres(PgPool),
    Sqlite(SqlitePool),
}

impl DatabasePool {
    pub async fn connect(database_url: &str, timeout: Duration) -> Result<Self, ServiceError> {
        let trimmed = database_url.trim();
        if trimmed.is_empty() {
            return Err(ServiceError::Internal("DATABASE_URL is not configured".to_owned()));
        }

        if trimmed.starts_with("postgres://") || trimmed.starts_with("postgresql://") {
            let pool = PgPoolOptions::new()
                .max_connections(10)
                .acquire_timeout(timeout)
                .connect(trimmed)
                .await
                .map_err(|err| ServiceError::Internal(format!("postgres connect failed: {err}")))?;
            return Ok(Self::Postgres(pool));
        }

        if let Some(file_path) = trimmed
            .strip_prefix("sqlite://")
            .filter(|p| !p.is_empty() && !p.starts_with(":memory:"))
        {
            if let Some(parent) = Path::new(file_path).parent() {
                if !parent.as_os_str().is_empty() {
                    std::fs::create_dir_all(parent).map_err(|err| {
                        ServiceError::Internal(format!("failed to prepare sqlite dir: {err}"))
                    })?;
                }
            }
        }

        let options = SqliteConnectOptions::from_str(trimmed)
            .map_err(|err| ServiceError::Internal(format!("invalid sqlite url: {err}")))?
            .create_if_missing(true);

        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .acquire_timeout(timeout)
            .connect_with(options)
            .await
            .map_err(|err| ServiceError::Internal(format!("sqlite connect failed: {err}")))?;

        Ok(Self::Sqlite(pool))
    }

    pub async fn migrate(&self) -> Result<(), ServiceError> {
        let migrator = sqlx::migrate!("./migrations");
        match self {
            Self::Postgres(pool) => migrator
                .run(pool)
                .await
                .map_err(|err| ServiceError::Internal(format!("postgres migration failed: {err}"))),
            Self::Sqlite(pool) => migrator
                .run(pool)
                .await
                .map_err(|err| ServiceError::Internal(format!("sqlite migration failed: {err}"))),
        }
    }

    pub async fn ping(&self) -> Result<bool, ServiceError> {
        match self {
            Self::Postgres(pool) => sqlx::query_scalar::<_, i32>("SELECT 1")
                .fetch_one(pool)
                .await
                .map(|v| v == 1)
                .map_err(|err| ServiceError::Internal(format!("postgres ping failed: {err}"))),
            Self::Sqlite(pool) => sqlx::query_scalar::<_, i32>("SELECT 1")
                .fetch_one(pool)
                .await
                .map(|v| v == 1)
                .map_err(|err| ServiceError::Internal(format!("sqlite ping failed: {err}"))),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::DatabasePool;
    use std::time::Duration;

    #[tokio::test]
    async fn sqlite_in_memory_connects_migrates_and_pings() {
        let pool = DatabasePool::connect("sqlite::memory:", Duration::from_secs(5))
            .await
            .expect("connect sqlite::memory:");
        pool.migrate().await.expect("run migrations");
        assert!(pool.ping().await.expect("ping"));
    }
}
