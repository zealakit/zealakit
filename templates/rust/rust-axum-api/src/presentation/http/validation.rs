use axum::body::Bytes;
use axum::extract::{FromRequest, Request};
use axum::response::Response;
use serde::de::DeserializeOwned;

use crate::error::{FieldValidationIssue, ServiceError};
use crate::presentation::http::error_handler::AppError;

pub trait Validate {
    fn validate(&self) -> Result<(), Vec<FieldValidationIssue>>;
}

/// Validates and trims a route/query resource identifier (NestJS `ParseIdPipe` equivalent).
pub fn parse_id(raw: &str, field: &str) -> Result<String, ServiceError> {
    let trimmed = raw.trim();
    if trimmed.is_empty()
        || trimmed.len() > 64
        || !trimmed
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_'))
    {
        return Err(ServiceError::Validation {
            message: "Validation failed".to_owned(),
            details: vec![FieldValidationIssue {
                field: field.to_owned(),
                constraints: vec![format!(
                    "{field} must be 1..=64 ASCII alphanumeric, '-' or '_' characters"
                )],
            }],
        });
    }
    Ok(trimmed.to_owned())
}

pub struct ValidatedJson<T>(pub T);

impl<S, T> FromRequest<S> for ValidatedJson<T>
where
    S: Send + Sync,
    T: DeserializeOwned + Validate,
{
    type Rejection = Response;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        let path = req.uri().path().to_owned();
        let bytes = Bytes::from_request(req, state).await.map_err(|err| {
            axum::response::IntoResponse::into_response(AppError::from_service(
                ServiceError::BadRequest(format!("Failed to read request body: {err}")),
                path.clone(),
                false,
            ))
        })?;

        let value: T = serde_json::from_slice(&bytes).map_err(|err| {
            let issue = extract_serde_issue(&err.to_string());
            axum::response::IntoResponse::into_response(AppError::from_service(
                ServiceError::Validation {
                    message: "Validation failed".to_owned(),
                    details: vec![issue],
                },
                path.clone(),
                false,
            ))
        })?;

        if let Err(details) = value.validate() {
            return Err(axum::response::IntoResponse::into_response(
                AppError::from_service(
                    ServiceError::Validation {
                        message: "Validation failed".to_owned(),
                        details,
                    },
                    path,
                    false,
                ),
            ));
        }

        Ok(Self(value))
    }
}

fn extract_serde_issue(message: &str) -> FieldValidationIssue {
    if let Some(rest) = message.strip_prefix("unknown field `") {
        if let Some((field, _)) = rest.split_once('`') {
            return FieldValidationIssue {
                field: field.to_owned(),
                constraints: vec![format!("unknown field '{field}' is not allowed")],
            };
        }
    }
    if let Some(rest) = message.strip_prefix("missing field `") {
        if let Some((field, _)) = rest.split_once('`') {
            return FieldValidationIssue {
                field: field.to_owned(),
                constraints: vec![format!("field '{field}' is required")],
            };
        }
    }
    FieldValidationIssue {
        field: "body".to_owned(),
        constraints: vec![message.to_owned()],
    }
}
