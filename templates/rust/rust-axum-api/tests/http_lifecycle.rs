use std::sync::Arc;
use std::time::Duration;

use axum::body::Body;
use axum::http::{header, Request, StatusCode};
use axum::response::IntoResponse;
use http_body_util::BodyExt;
use serde_json::Value;
use tower::ServiceExt;

use service_core::application::HealthService;
use service_core::config::DatabaseKind;
use service_core::domain::{AuthActor, TokenVerifier};
use service_core::error::ServiceError;
use service_core::infrastructure::{MemoryHealthRepository, StaticTokenVerifier};
use service_core::presentation::http::error_handler::AppError;
use service_core::presentation::http::{build_router, AppState};

struct ViewerTokenVerifier;

impl TokenVerifier for ViewerTokenVerifier {
    fn verify(&self, token: &str) -> Option<AuthActor> {
        if token == "viewer-token" {
            Some(AuthActor {
                id: "viewer-1".to_owned(),
                roles: vec!["viewer".to_owned()],
                permissions: vec![],
            })
        } else {
            None
        }
    }
}

fn test_state(verifier: Arc<dyn TokenVerifier>, is_development: bool) -> AppState {
    AppState {
        health_service: HealthService::new(
            "rust-axum-api-test",
            DatabaseKind::Sqlite,
            Duration::from_secs(5),
            Arc::new(MemoryHealthRepository),
        ),
        token_verifier: verifier,
        is_development,
    }
}

async fn read_json(response: axum::response::Response) -> (StatusCode, Option<String>, Value) {
    let status = response.status();
    let req_id = response
        .headers()
        .get("x-request-id")
        .and_then(|v| v.to_str().ok())
        .map(str::to_owned);
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    let json = serde_json::from_slice(&bytes).unwrap();
    (status, req_id, json)
}

#[tokio::test]
async fn health_returns_unified_success_envelope_and_request_id() {
    let app = build_router(test_state(
        Arc::new(StaticTokenVerifier::new("secret-token")),
        false,
    ));
    let response = app
        .oneshot(
            Request::builder()
                .uri("/health")
                .header("x-request-id", "trace-axum-1")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();

    assert_eq!(
        response
            .headers()
            .get("x-content-type-options")
            .and_then(|v| v.to_str().ok()),
        Some("nosniff")
    );
    assert_eq!(
        response
            .headers()
            .get("x-frame-options")
            .and_then(|v| v.to_str().ok()),
        Some("DENY")
    );
    assert_eq!(
        response
            .headers()
            .get("referrer-policy")
            .and_then(|v| v.to_str().ok()),
        Some("no-referrer")
    );
    assert_eq!(
        response
            .headers()
            .get("cross-origin-opener-policy")
            .and_then(|v| v.to_str().ok()),
        Some("same-origin")
    );
    assert!(response.headers().get("x-powered-by").is_none());
    assert!(response.headers().get("server").is_none());

    let (status, req_id, body) = read_json(response).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(req_id.as_deref(), Some("trace-axum-1"));
    assert_eq!(body["success"], true);
    assert_eq!(body["data"]["status"], "ok");
    assert_eq!(body["data"]["database"], "sqlite");
}

#[tokio::test]
async fn raw_ping_supports_envelope_opt_out() {
    let app = build_router(test_state(
        Arc::new(StaticTokenVerifier::new("secret-token")),
        false,
    ));
    let response = app
        .oneshot(
            Request::builder()
                .uri("/raw/ping")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();

    assert_eq!(response.status(), StatusCode::OK);
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    assert_eq!(std::str::from_utf8(&bytes).unwrap(), "pong");
}

#[tokio::test]
async fn validation_rejects_unknown_and_empty_fields_with_field_details() {
    let app = build_router(test_state(
        Arc::new(StaticTokenVerifier::new("secret-token")),
        false,
    ));
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/echo")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(r#"{"message":"hi","extra":123}"#))
                .unwrap(),
        )
        .await
        .unwrap();

    let (status, _, body) = read_json(response).await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert_eq!(body["success"], false);
    assert_eq!(body["code"], "VALIDATION_ERROR");
    assert_eq!(body["path"], "/api/v1/echo");
    assert_eq!(body["details"][0]["field"], "extra");

    let empty_resp = app
        .oneshot(
            Request::builder()
                .method("POST")
                .uri("/api/v1/echo")
                .header(header::CONTENT_TYPE, "application/json")
                .body(Body::from(r#"{"message":"   "}"#))
                .unwrap(),
        )
        .await
        .unwrap();
    let (empty_status, _, empty_body) = read_json(empty_resp).await;
    assert_eq!(empty_status, StatusCode::BAD_REQUEST);
    assert_eq!(empty_body["details"][0]["field"], "message");
}

#[tokio::test]
async fn auth_and_role_guards_enforce_401_403_and_200() {
    let unauth_app = build_router(test_state(
        Arc::new(StaticTokenVerifier::new("secret-token")),
        false,
    ));
    let unauth_resp = unauth_app
        .oneshot(
            Request::builder()
                .uri("/api/v1/admin/ping")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let (unauth_status, _, unauth_body) = read_json(unauth_resp).await;
    assert_eq!(unauth_status, StatusCode::UNAUTHORIZED);
    assert_eq!(unauth_body["code"], "UNAUTHORIZED");

    let viewer_app = build_router(test_state(Arc::new(ViewerTokenVerifier), false));
    let forbidden_resp = viewer_app
        .oneshot(
            Request::builder()
                .uri("/api/v1/admin/ping")
                .header(header::AUTHORIZATION, "Bearer viewer-token")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let (forbidden_status, _, forbidden_body) = read_json(forbidden_resp).await;
    assert_eq!(forbidden_status, StatusCode::FORBIDDEN);
    assert_eq!(forbidden_body["code"], "FORBIDDEN");

    let admin_app = build_router(test_state(
        Arc::new(StaticTokenVerifier::new("secret-token")),
        false,
    ));
    let ok_resp = admin_app
        .oneshot(
            Request::builder()
                .uri("/api/v1/admin/ping")
                .header(header::AUTHORIZATION, "Bearer secret-token")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let (ok_status, _, ok_body) = read_json(ok_resp).await;
    assert_eq!(ok_status, StatusCode::OK);
    assert_eq!(ok_body["success"], true);
    assert_eq!(ok_body["data"]["actor_id"], "local-admin");
}

#[tokio::test]
async fn not_found_and_production_errors_never_leak_internal_details() {
    let app = build_router(test_state(
        Arc::new(StaticTokenVerifier::new("secret-token")),
        false,
    ));
    let not_found_resp = app
        .oneshot(
            Request::builder()
                .uri("/api/v1/missing")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    let (nf_status, _, nf_body) = read_json(not_found_resp).await;
    assert_eq!(nf_status, StatusCode::NOT_FOUND);
    assert_eq!(nf_body["code"], "NOT_FOUND");
    assert_eq!(nf_body["path"], "/api/v1/missing");

    let prod_err = AppError::from_service(
        ServiceError::Internal("db password leaked".to_owned()),
        "/api/v1/internal",
        false,
    )
    .into_response();
    let (prod_status, _, prod_body) = read_json(prod_err).await;
    assert_eq!(prod_status, StatusCode::INTERNAL_SERVER_ERROR);
    assert_eq!(prod_body["code"], "INTERNAL_SERVER_ERROR");
    assert_eq!(prod_body["details"], Value::Null);
}
