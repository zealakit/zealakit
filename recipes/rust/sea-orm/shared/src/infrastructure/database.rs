use std::path::Path;
use std::time::Duration;

use sea_orm::{ConnectOptions, ConnectionTrait, Database, DatabaseConnection, EntityTrait};

use crate::error::ServiceError;
use crate::infrastructure::entity;

const INIT_MIGRATION_SQL: &str = include_str!("../../migrations/0001_init.sql");

pub async fn connect_and_migrate(
    database_url: &str,
    timeout: Duration,
) -> Result<DatabaseConnection, ServiceError> {
    let trimmed = database_url.trim();
    if trimmed.is_empty() {
        return Err(ServiceError::Internal("DATABASE_URL is not configured".to_owned()));
    }

    let normalized_url = normalize_sqlite_url(trimmed)?;

    let mut options = ConnectOptions::new(normalized_url);
    options
        .max_connections(10)
        .connect_timeout(timeout)
        .acquire_timeout(timeout)
        .sqlx_logging(false);

    let conn = Database::connect(options)
        .await
        .map_err(|err| ServiceError::Internal(format!("sea-orm connect failed: {err}")))?;

    for stmt in INIT_MIGRATION_SQL.split(';') {
        let sql = stmt.trim();
        if sql.is_empty() {
            continue;
        }
        conn.execute_unprepared(sql)
            .await
            .map_err(|err| ServiceError::Internal(format!("sea-orm migration failed: {err}")))?;
    }

    Ok(conn)
}

pub async fn ping_database(conn: &DatabaseConnection) -> Result<bool, ServiceError> {
    let rows = entity::Entity::find()
        .all(conn)
        .await
        .map_err(|err| ServiceError::Internal(format!("sea-orm ping failed: {err}")))?;
    Ok(!rows.is_empty())
}

fn normalize_sqlite_url(url: &str) -> Result<String, ServiceError> {
    if let Some(file_path) = url
        .strip_prefix("sqlite://")
        .filter(|p| !p.is_empty() && !p.starts_with(":memory:"))
    {
        let clean_path = file_path.split('?').next().unwrap_or(file_path);
        if let Some(parent) = Path::new(clean_path).parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent).map_err(|err| {
                    ServiceError::Internal(format!("failed to prepare sqlite dir: {err}"))
                })?;
            }
        }
        if !url.contains("mode=") {
            let sep = if url.contains('?') { '&' } else { '?' };
            return Ok(format!("{url}{sep}mode=rwc"));
        }
    }
    Ok(url.to_owned())
}

#[cfg(test)]
mod tests {
    use super::{connect_and_migrate, ping_database};
    use std::time::Duration;

    #[tokio::test]
    async fn sqlite_in_memory_connects_migrates_and_seeds() {
        let conn = connect_and_migrate("sqlite::memory:", Duration::from_secs(5))
            .await
            .expect("connect sqlite::memory:");
        assert!(ping_database(&conn).await.expect("ping seeded metadata"));
    }
}
