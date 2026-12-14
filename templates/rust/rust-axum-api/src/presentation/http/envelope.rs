use std::time::{SystemTime, UNIX_EPOCH};

use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct SuccessEnvelope<T: Serialize> {
    pub success: bool,
    pub data: T,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub meta: Option<serde_json::Value>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ErrorEnvelope {
    pub success: bool,
    pub status_code: u16,
    pub code: String,
    pub message: String,
    pub details: serde_json::Value,
    pub timestamp: String,
    pub path: String,
}

pub fn ok<T: Serialize>(data: T) -> (StatusCode, Json<SuccessEnvelope<T>>) {
    (
        StatusCode::OK,
        Json(SuccessEnvelope {
            success: true,
            data,
            meta: None,
        }),
    )
}

pub fn created<T: Serialize>(data: T) -> (StatusCode, Json<SuccessEnvelope<T>>) {
    (
        StatusCode::CREATED,
        Json(SuccessEnvelope {
            success: true,
            data,
            meta: None,
        }),
    )
}

pub fn paginated<T: Serialize>(
    data: T,
    meta: serde_json::Value,
) -> (StatusCode, Json<SuccessEnvelope<T>>) {
    (
        StatusCode::OK,
        Json(SuccessEnvelope {
            success: true,
            data,
            meta: Some(meta),
        }),
    )
}

/// Opt-out helper when a route intentionally returns a raw un-enveloped response.
pub fn raw_text(body: impl Into<String>) -> Response {
    (StatusCode::OK, body.into()).into_response()
}

pub fn build_error_envelope(
    path: impl Into<String>,
    status_code: u16,
    code: impl Into<String>,
    message: impl Into<String>,
    details: serde_json::Value,
) -> ErrorEnvelope {
    ErrorEnvelope {
        success: false,
        status_code,
        code: code.into(),
        message: message.into(),
        details,
        timestamp: utc_timestamp_iso8601(),
        path: path.into(),
    }
}

fn utc_timestamp_iso8601() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format_unix_secs_iso8601(secs)
}

fn format_unix_secs_iso8601(secs: u64) -> String {
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    let hour = rem / 3_600;
    let minute = (rem % 3_600) / 60;
    let second = rem % 60;

    // Howard Hinnant's civil-from-days algorithm (UTC).
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + if m <= 2 { 1 } else { 0 };

    format!("{year:04}-{m:02}-{d:02}T{hour:02}:{minute:02}:{second:02}Z")
}
