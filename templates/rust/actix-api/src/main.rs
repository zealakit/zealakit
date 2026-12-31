use std::sync::Arc;

use actix_web::{web, App, HttpServer};
use tracing_subscriber::EnvFilter;

use service_core::application::HealthService;
use service_core::config::AppConfig;
use service_core::infrastructure::{MemoryHealthRepository, StaticTokenVerifier};
use service_core::presentation::http::request_logging::RequestLogging;
use service_core::presentation::http::security_headers::security_headers;
use service_core::presentation::http::{configure_routes, AppState};

#[actix_rt::main]
async fn main() -> std::io::Result<()> {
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

    let state = web::Data::new(AppState {
        health_service: HealthService::new(
            config.app_name.clone(),
            config.database_kind(),
            config.request_timeout,
            Arc::new(MemoryHealthRepository),
        ),
        token_verifier: Arc::new(StaticTokenVerifier::new(config.auth_token.clone())),
        is_development: config.is_development(),
    });

    tracing::info!(%addr, service = %config.app_name, "actix-web server listening");

    HttpServer::new(move || {
        App::new()
            .app_data(state.clone())
            .wrap(security_headers())
            .wrap(RequestLogging)
            .configure(configure_routes)
    })
    .bind(addr)?
    .run()
    .await
}
