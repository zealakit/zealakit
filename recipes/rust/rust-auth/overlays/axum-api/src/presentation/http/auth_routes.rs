use axum::extract::State;
use axum::http::{StatusCode, Uri};
use axum::middleware;
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};

use crate::domain::auth::AuthTokens;
use crate::error::{FieldValidationIssue, ServiceError};
use crate::presentation::http::auth::{require_auth, CurrentUser};
use crate::presentation::http::envelope::{created, ok, SuccessEnvelope};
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

pub fn auth_router(state: &AppState) -> Router<AppState> {
    let protected = Router::new()
        .route("/api/v1/auth/me", get(me_handler))
        .route_layer(middleware::from_fn_with_state(
            state.token_verifier.clone(),
            require_auth,
        ));

    Router::new()
        .route("/api/v1/auth/register", post(register_handler))
        .route("/api/v1/auth/login", post(login_handler))
        .merge(protected)
}

async fn register_handler(
    State(state): State<AppState>,
    uri: Uri,
    ValidatedJson(payload): ValidatedJson<AuthCredentialsRequest>,
) -> Result<(StatusCode, Json<SuccessEnvelope<AuthTokens>>), AppError> {
    let auth_service = state.auth_service.clone();
    let tokens = tokio::task::spawn_blocking(move || auth_service.register(&payload.email, &payload.password))
        .await
        .map_err(|err| {
            AppError::from_service(
                ServiceError::Internal(format!("auth worker failed: {err}")),
                uri.path(),
                state.is_development,
            )
        })?
        .map_err(|err| AppError::from_service(err, uri.path(), state.is_development))?;
    Ok(created(tokens))
}

async fn login_handler(
    State(state): State<AppState>,
    uri: Uri,
    ValidatedJson(payload): ValidatedJson<AuthCredentialsRequest>,
) -> Result<Json<SuccessEnvelope<AuthTokens>>, AppError> {
    let auth_service = state.auth_service.clone();
    let tokens = tokio::task::spawn_blocking(move || auth_service.login(&payload.email, &payload.password))
        .await
        .map_err(|err| {
            AppError::from_service(
                ServiceError::Internal(format!("auth worker failed: {err}")),
                uri.path(),
                state.is_development,
            )
        })?
        .map_err(|err| AppError::from_service(err, uri.path(), state.is_development))?;
    Ok(ok(tokens).1)
}

async fn me_handler(CurrentUser(actor): CurrentUser) -> Json<SuccessEnvelope<CurrentUserResponse>> {
    ok(CurrentUserResponse {
        id: actor.id,
        roles: actor.roles,
        permissions: actor.permissions,
    })
    .1
}
