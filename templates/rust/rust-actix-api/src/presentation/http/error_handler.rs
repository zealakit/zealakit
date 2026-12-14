use std::fmt;

use actix_web::http::StatusCode;
use actix_web::{web, HttpRequest, HttpResponse, ResponseError};

use crate::error::ServiceError;
use crate::presentation::http::envelope::build_error_envelope;
use crate::presentation::http::AppState;

#[derive(Debug)]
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

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{}", self.error)
    }
}

impl ResponseError for AppError {
    fn status_code(&self) -> StatusCode {
        match &self.error {
            ServiceError::Validation { .. } | ServiceError::BadRequest(_) => StatusCode::BAD_REQUEST,
            ServiceError::Unauthorized(_) => StatusCode::UNAUTHORIZED,
            ServiceError::Forbidden(_) => StatusCode::FORBIDDEN,
            ServiceError::NotFound(_) => StatusCode::NOT_FOUND,
            ServiceError::Conflict(_) => StatusCode::CONFLICT,
            ServiceError::Timeout => StatusCode::GATEWAY_TIMEOUT,
            ServiceError::Internal(_) => StatusCode::INTERNAL_SERVER_ERROR,
        }
    }

    fn error_response(&self) -> HttpResponse {
        let status = self.status_code();
        let (code, message, details) = match &self.error {
            ServiceError::Validation { message, details } => (
                "VALIDATION_ERROR",
                message.clone(),
                serde_json::to_value(details).unwrap_or(serde_json::Value::Null),
            ),
            ServiceError::BadRequest(msg) => ("BAD_REQUEST", msg.clone(), serde_json::Value::Null),
            ServiceError::Unauthorized(msg) => {
                ("UNAUTHORIZED", msg.clone(), serde_json::Value::Null)
            }
            ServiceError::Forbidden(msg) => ("FORBIDDEN", msg.clone(), serde_json::Value::Null),
            ServiceError::NotFound(msg) => ("NOT_FOUND", msg.clone(), serde_json::Value::Null),
            ServiceError::Conflict(msg) => ("CONFLICT", msg.clone(), serde_json::Value::Null),
            ServiceError::Timeout => (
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
                    "INTERNAL_SERVER_ERROR",
                    "Internal server error".to_owned(),
                    details,
                )
            }
        };

        HttpResponse::build(status).json(build_error_envelope(
            self.path.clone(),
            status.as_u16(),
            code,
            message,
            details,
        ))
    }
}

pub async fn not_found_handler(state: web::Data<AppState>, req: HttpRequest) -> HttpResponse {
    AppError::from_service(
        ServiceError::NotFound("Route not found".to_owned()),
        req.path(),
        state.is_development,
    )
    .error_response()
}
