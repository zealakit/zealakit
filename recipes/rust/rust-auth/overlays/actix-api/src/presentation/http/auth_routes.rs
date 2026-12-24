use actix_web::{web, HttpRequest, HttpResponse};
use serde::{Deserialize, Serialize};

use crate::error::{FieldValidationIssue, ServiceError};
use crate::presentation::http::auth::CurrentUser;
use crate::presentation::http::envelope::{created, ok};
use crate::presentation::http::error_handler::AppError;
use crate::presentation::http::validation::{Validate, ValidatedJson};
use crate::presentation::http::AppState;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct AuthCredentialsRequest {
    pub email: String,
    pub password: String,
}

impl Validate for AuthCredentialsRequest {
    fn validate(&self) -> Result<(), Vec<FieldValidationIssue>> {
        let mut issues = Vec::new();
        if self.email.trim().is_empty() {
            issues.push(FieldValidationIssue {
                field: "email".to_owned(),
                constraints: vec!["email must not be empty".to_owned()],
            });
        }
        if self.password.is_empty() {
            issues.push(FieldValidationIssue {
                field: "password".to_owned(),
                constraints: vec!["password must not be empty".to_owned()],
            });
        }
        if !issues.is_empty() {
            return Err(issues);
        }
        Ok(())
    }
}

#[derive(Debug, Serialize)]
pub struct CurrentUserResponse {
    pub id: String,
    pub roles: Vec<String>,
    pub permissions: Vec<String>,
}

pub fn configure_auth_routes(cfg: &mut web::ServiceConfig) {
    cfg.route("/api/v1/auth/register", web::post().to(register_handler))
        .route("/api/v1/auth/login", web::post().to(login_handler))
        .route("/api/v1/auth/me", web::get().to(me_handler));
}

async fn register_handler(
    state: web::Data<AppState>,
    req: HttpRequest,
    ValidatedJson(payload): ValidatedJson<AuthCredentialsRequest>,
) -> Result<HttpResponse, AppError> {
    let auth_service = state.auth_service.clone();
    let tokens = web::block(move || auth_service.register(&payload.email, &payload.password))
        .await
        .map_err(|err| {
            AppError::from_service(
                ServiceError::Internal(format!("auth worker failed: {err}")),
                req.path(),
                state.is_development,
            )
        })?
        .map_err(|err| AppError::from_service(err, req.path(), state.is_development))?;
    Ok(created(tokens))
}

async fn login_handler(
    state: web::Data<AppState>,
    req: HttpRequest,
    ValidatedJson(payload): ValidatedJson<AuthCredentialsRequest>,
) -> Result<HttpResponse, AppError> {
    let auth_service = state.auth_service.clone();
    let tokens = web::block(move || auth_service.login(&payload.email, &payload.password))
        .await
        .map_err(|err| {
            AppError::from_service(
                ServiceError::Internal(format!("auth worker failed: {err}")),
                req.path(),
                state.is_development,
            )
        })?
        .map_err(|err| AppError::from_service(err, req.path(), state.is_development))?;
    Ok(ok(tokens))
}

async fn me_handler(CurrentUser(actor): CurrentUser) -> HttpResponse {
    ok(CurrentUserResponse {
        id: actor.id,
        roles: actor.roles,
        permissions: actor.permissions,
    })
}
