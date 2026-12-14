use std::future::{ready, Ready};

use actix_web::dev::Payload;
use actix_web::http::header::AUTHORIZATION;
use actix_web::{web, FromRequest, HttpRequest};

use crate::domain::AuthActor;
use crate::error::ServiceError;
use crate::presentation::http::error_handler::AppError;
use crate::presentation::http::AppState;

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

pub struct AuthenticatedActor(pub AuthActor);

impl FromRequest for AuthenticatedActor {
    type Error = AppError;
    type Future = Ready<Result<Self, Self::Error>>;

    fn from_request(req: &HttpRequest, _payload: &mut Payload) -> Self::Future {
        let path = req.path().to_owned();
        let Some(state) = req.app_data::<web::Data<AppState>>() else {
            return ready(Err(AppError::from_service(
                ServiceError::Internal("Application state missing".to_owned()),
                path,
                false,
            )));
        };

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
            return ready(Err(AppError::from_service(
                ServiceError::Unauthorized("Missing or invalid authorization token".to_owned()),
                path,
                state.is_development,
            )));
        };

        let Some(actor) = state.token_verifier.verify(token) else {
            return ready(Err(AppError::from_service(
                ServiceError::Unauthorized("Invalid or expired authorization token".to_owned()),
                path,
                state.is_development,
            )));
        };

        ready(Ok(Self(actor)))
    }
}

pub fn require_role(
    actor: &AuthActor,
    allowed_roles: &[&str],
    path: &str,
    is_development: bool,
) -> Result<(), AppError> {
    if !actor.has_any_role(allowed_roles) {
        return Err(AppError::from_service(
            ServiceError::Forbidden("Insufficient permissions".to_owned()),
            path,
            is_development,
        ));
    }
    Ok(())
}
