use std::env;
use std::net::SocketAddr;
use std::time::Duration;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DatabaseKind {
    Sqlite,
    Postgres,
}

#[derive(Debug, Clone)]
pub struct AppConfig {
    pub app_name: String,
    pub app_env: String,
    pub host: String,
    pub port: u16,
    pub request_timeout: Duration,
    pub log_level: String,
    pub database_url: String,
    pub auth_token: String,
}

impl AppConfig {
    pub fn from_env() -> Self {
        let app_name = env_or_default("APP_NAME", "rust-actix-api");
        let app_env = env_or_default("APP_ENV", "development");
        let host = env_or_default("HOST", "127.0.0.1");
        let port = env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok())
            .unwrap_or(8080);
        let timeout_ms = env::var("REQUEST_TIMEOUT_MS")
            .ok()
            .and_then(|v| v.parse::<u64>().ok())
            .unwrap_or(5_000);
        let log_level = env_or_default("LOG_LEVEL", "info");
        let database_url = env::var("DATABASE_URL")
            .ok()
            .map(|v| v.trim().to_owned())
            .unwrap_or_default();
        let auth_token = env::var("AUTH_TOKEN").unwrap_or_default();

        Self {
            app_name,
            app_env,
            host,
            port,
            request_timeout: Duration::from_millis(timeout_ms),
            log_level,
            database_url,
            auth_token,
        }
    }

    pub fn is_development(&self) -> bool {
        self.app_env.eq_ignore_ascii_case("development")
    }

    pub fn socket_addr(&self) -> Result<SocketAddr, std::net::AddrParseError> {
        format!("{}:{}", self.host, self.port).parse()
    }

    pub fn database_kind(&self) -> DatabaseKind {
        if self.database_url.starts_with("postgres://")
            || self.database_url.starts_with("postgresql://")
        {
            DatabaseKind::Postgres
        } else {
            DatabaseKind::Sqlite
        }
    }
}

fn env_or_default(key: &str, default: &str) -> String {
    env::var(key)
        .ok()
        .map(|v| v.trim().to_owned())
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| default.to_owned())
}
