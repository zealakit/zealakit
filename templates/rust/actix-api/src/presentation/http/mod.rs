pub mod auth;
pub mod envelope;
pub mod error_handler;
pub mod request_logging;
pub mod security_headers;
pub mod validation;

use std::sync::Arc;

use actix_web::{web, HttpRequest, HttpResponse};
use serde::{Deserialize, Serialize};

use crate::application::HealthService;
use crate::domain::TokenVerifier;
use crate::error::FieldValidationIssue;
use crate::presentation::http::auth::{require_role, CurrentUser};
use crate::presentation::http::envelope::{ok, raw_text};
use crate::presentation::http::error_handler::{not_found_handler, AppError};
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

pub fn configure_routes(cfg: &mut web::ServiceConfig) {
    cfg.route("/health", web::get().to(health_handler))
        .route("/raw/ping", web::get().to(raw_ping_handler))
        .route("/api/v1/echo", web::post().to(echo_handler))
        .route("/api/v1/admin/ping", web::get().to(admin_ping_handler))
        .default_service(web::route().to(not_found_handler));
}

async fn health_handler(
    state: web::Data<AppState>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    let report = state
        .health_service
        .check()
        .await
        .map_err(|err| AppError::from_service(err, req.path(), state.is_development))?;
    Ok(ok(report))
}

async fn raw_ping_handler() -> HttpResponse {
    raw_text("pong")
}

async fn echo_handler(ValidatedJson(payload): ValidatedJson<EchoRequest>) -> HttpResponse {
    ok(EchoResponse {
        message: payload.message.trim().to_owned(),
    })
}

async fn admin_ping_handler(
    state: web::Data<AppState>,
    req: HttpRequest,
    CurrentUser(actor): CurrentUser,
) -> Result<HttpResponse, AppError> {
    require_role(&actor, &["admin"], req.path(), state.is_development)?;
    Ok(ok(AdminPingResponse {
        actor_id: actor.id,
        roles: actor.roles,
    }))
}
