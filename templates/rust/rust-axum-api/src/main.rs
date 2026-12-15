use std::sync::Arc;

use tokio::net::TcpListener;
use tracing_subscriber::EnvFilter;

use service_core::application::HealthService;
use service_core::config::AppConfig;
use service_core::infrastructure::{MemoryHealthRepository, StaticTokenVerifier};
use service_core::presentation::http::{build_router, AppState};
// zealakit-protocol-imports

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();
    let config = AppConfig::from_env();

    let filter = EnvFilter::try_new(&config.log_level).unwrap_or_else(|_| EnvFilter::new("info"));
    tracing_subscriber::fmt().with_env_filter(filter).init();

    let addr = match config.socket_addr() {
        Ok(addr) => addr,
        Err(err) => {
            tracing::error!(error = %err, "invalid bind address");
            std::process::exit(1);
        }
    };

    let state = AppState {
        health_service: HealthService::new(
            config.app_name.clone(),
            config.database_kind(),
            config.request_timeout,
            Arc::new(MemoryHealthRepository),
        ),
        token_verifier: Arc::new(StaticTokenVerifier::new(config.auth_token.clone())),
        is_development: config.is_development(),
    };

    let listener = match TcpListener::bind(addr).await {
        Ok(listener) => listener,
        Err(err) => {
            tracing::error!(%addr, error = %err, "failed to bind TCP listener");
            std::process::exit(1);
        }
    };

    tracing::info!(%addr, service = %config.app_name, "axum server listening");
    // zealakit-protocol-mounts

    if let Err(err) = axum::serve(listener, build_router(state))
        .with_graceful_shutdown(shutdown_signal())
        .await
    {
        tracing::error!(error = %err, "server exited with error");
        std::process::exit(1);
    }
}

async fn shutdown_signal() {
    let _ = tokio::signal::ctrl_c().await;
    tracing::info!("shutdown signal received");
}
