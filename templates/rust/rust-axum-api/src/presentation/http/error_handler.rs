use axum::extract::State;
use axum::http::{StatusCode, Uri};
use axum::response::{IntoResponse, Response};
use axum::Json;

use crate::error::ServiceError;
use crate::presentation::http::envelope::build_error_envelope;
use crate::presentation::http::AppState;

pub struct AppError {
    pub error: ServiceError,
    pub path: String,
    pub is_development: bool,
}

impl AppError {
    pub fn from_service(error: ServiceError, path: impl Into<String>, is_development: bool) -> Self {
        Self {
            error,
            path: path.into(),
            is_development,
        }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code, message, details) = match &self.error {
            ServiceError::Validation { message, details } => (
                StatusCode::BAD_REQUEST,
                "VALIDATION_ERROR",
                message.clone(),
                serde_json::to_value(details).unwrap_or(serde_json::Value::Null),
            ),
            ServiceError::BadRequest(msg) => (
                StatusCode::BAD_REQUEST,
                "BAD_REQUEST",
                msg.clone(),
                serde_json::Value::Null,
            ),
            ServiceError::Unauthorized(msg) => (
                StatusCode::UNAUTHORIZED,
                "UNAUTHORIZED",
                msg.clone(),
                serde_json::Value::Null,
            ),
            ServiceError::Forbidden(msg) => (
                StatusCode::FORBIDDEN,
                "FORBIDDEN",
                msg.clone(),
                serde_json::Value::Null,
            ),
            ServiceError::NotFound(msg) => (
                StatusCode::NOT_FOUND,
                "NOT_FOUND",
                msg.clone(),
                serde_json::Value::Null,
            ),
            ServiceError::Conflict(msg) => (
                StatusCode::CONFLICT,
                "CONFLICT",
                msg.clone(),
                serde_json::Value::Null,
            ),
            ServiceError::Timeout => (
                StatusCode::GATEWAY_TIMEOUT,
                "TIMEOUT",
                "Upstream or repository operation timed out".to_owned(),
                serde_json::Value::Null,
            ),
            ServiceError::Internal(msg) => {
                tracing::error!(path = %self.path, error = %msg, "unhandled internal error");
                let details = if self.is_development {
                    serde_json::Value::String(msg.clone())
                } else {
                    serde_json::Value::Null
                };
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "INTERNAL_SERVER_ERROR",
                    "Internal server error".to_owned(),
                    details,
                )
            }
        };

        let envelope = build_error_envelope(
            self.path,
            status.as_u16(),
            code,
            message,
            details,
        );
        (status, Json(envelope)).into_response()
    }
}

pub async fn not_found_handler(State(state): State<AppState>, uri: Uri) -> Response {
    AppError::from_service(
        ServiceError::NotFound("Route not found".to_owned()),
        uri.path(),
        state.is_development,
    )
    .into_response()
}
