use std::sync::Arc;

use axum::extract::{Request, State};
use axum::http::header::AUTHORIZATION;
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};

use crate::domain::AuthActor;
use crate::error::ServiceError;
use crate::presentation::http::error_handler::AppError;

pub trait TokenVerifier: Send + Sync {
    fn verify(&self, token: &str) -> Option<AuthActor>;
}

#[derive(Clone)]
pub struct StaticTokenVerifier {
    expected_token: String,
}

impl StaticTokenVerifier {
    pub fn new(expected_token: impl Into<String>) -> Self {
        Self {
            expected_token: expected_token.into(),
        }
    }
}

impl TokenVerifier for StaticTokenVerifier {
    fn verify(&self, token: &str) -> Option<AuthActor> {
        if self.expected_token.is_empty() || token != self.expected_token {
            return None;
        }
        Some(AuthActor {
            id: "local-admin".to_owned(),
            roles: vec!["admin".to_owned()],
        })
    }
}

pub async fn require_auth(
    State(verifier): State<Arc<dyn TokenVerifier>>,
    mut req: Request,
    next: Next,
) -> Response {
    let path = req.uri().path().to_owned();
    let header_value = req
        .headers()
        .get(AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");

    let token = header_value
        .strip_prefix("Bearer ")
        .or_else(|| header_value.strip_prefix("bearer "))
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let Some(token) = token else {
        return AppError::from_service(
            ServiceError::Unauthorized("Missing or invalid authorization token".to_owned()),
            path,
            false,
        )
        .into_response();
    };

    let Some(actor) = verifier.verify(token) else {
        return AppError::from_service(
            ServiceError::Unauthorized("Invalid or expired authorization token".to_owned()),
            path,
            false,
        )
        .into_response();
    };

    req.extensions_mut().insert(actor);
    next.run(req).await
}

pub async fn require_role(
    State(allowed_roles): State<Arc<Vec<&'static str>>>,
    req: Request,
    next: Next,
) -> Response {
    let path = req.uri().path().to_owned();
    let Some(actor) = req.extensions().get::<AuthActor>() else {
        return AppError::from_service(
            ServiceError::Unauthorized("Authentication required".to_owned()),
            path,
            false,
        )
        .into_response();
    };

    if !actor.has_any_role(&allowed_roles) {
        return AppError::from_service(
            ServiceError::Forbidden("Insufficient permissions".to_owned()),
            path,
            false,
        )
        .into_response();
    }

    next.run(req).await
}
