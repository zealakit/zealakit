pub mod auth;
pub mod envelope;
pub mod error_handler;
pub mod request_logging;
pub mod security_headers;
pub mod validation;
// zealakit-protocol-mods

use std::sync::Arc;

use axum::extract::State;
use axum::middleware;
use axum::response::Response;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::application::HealthService;
use crate::domain::{HealthReport, TokenVerifier};
use crate::error::FieldValidationIssue;
use crate::presentation::http::auth::{require_auth, require_role, CurrentUser};
use crate::presentation::http::envelope::{ok, raw_text, SuccessEnvelope};
use crate::presentation::http::error_handler::{not_found_handler, AppError};
use crate::presentation::http::request_logging::request_logging;
use crate::presentation::http::security_headers::security_headers;
use crate::presentation::http::validation::{Validate, ValidatedJson};

#[derive(Clone)]
pub struct AppState {
    pub health_service: HealthService,
    pub token_verifier: Arc<dyn TokenVerifier>,
    pub is_development: bool,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EchoRequest {
    pub message: String,
}

impl Validate for EchoRequest {
    fn validate(&self) -> Result<(), Vec<FieldValidationIssue>> {
        if self.message.trim().is_empty() {
            return Err(vec![FieldValidationIssue {
                field: "message".to_owned(),
                constraints: vec!["message must not be empty".to_owned()],
            }]);
        }
        Ok(())
    }
}

#[derive(Debug, Serialize)]
pub struct EchoResponse {
    pub message: String,
}

#[derive(Debug, Serialize)]
pub struct AdminPingResponse {
    pub actor_id: String,
    pub roles: Vec<String>,
}

pub fn build_router(state: AppState) -> Router {
    let admin_roles = Arc::new(vec!["admin"]);

    let admin_routes = Router::new()
        .route("/api/v1/admin/ping", get(admin_ping_handler))
        .route_layer(middleware::from_fn_with_state(admin_roles, require_role))
        .route_layer(middleware::from_fn_with_state(
            Arc::clone(&state.token_verifier),
            require_auth,
        ));

    Router::new()
        .route("/health", get(health_handler))
        .route("/raw/ping", get(raw_ping_handler))
        .route("/api/v1/echo", post(echo_handler))
        // zealakit-protocol-routes
        .merge(admin_routes)
        .fallback(not_found_handler)
        .layer(middleware::from_fn(security_headers))
        .layer(middleware::from_fn(request_logging))
        .with_state(state)
}

async fn health_handler(
    State(state): State<AppState>,
    uri: axum::http::Uri,
) -> Result<Json<SuccessEnvelope<HealthReport>>, AppError> {
    let report = state
        .health_service
        .check()
        .await
        .map_err(|err| AppError::from_service(err, uri.path(), state.is_development))?;
    Ok(ok(report).1)
}

async fn raw_ping_handler() -> Response {
    raw_text("pong")
}

async fn echo_handler(ValidatedJson(payload): ValidatedJson<EchoRequest>) -> Json<SuccessEnvelope<EchoResponse>> {
    ok(EchoResponse {
        message: payload.message.trim().to_owned(),
    })
    .1
}

async fn admin_ping_handler(
    CurrentUser(actor): CurrentUser,
) -> Json<SuccessEnvelope<AdminPingResponse>> {
    ok(AdminPingResponse {
        actor_id: actor.id,
        roles: actor.roles,
    })
    .1
}
