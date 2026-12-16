use std::sync::Arc;
use std::time::Duration;

use actix_web::http::{header, StatusCode};
use actix_web::{test, web, App, ResponseError};
use serde_json::Value;

use service_core::application::HealthService;
use service_core::config::DatabaseKind;
use service_core::domain::{AuthActor, TokenVerifier};
use service_core::error::ServiceError;
use service_core::infrastructure::{MemoryHealthRepository, StaticTokenVerifier};
use service_core::presentation::http::error_handler::AppError;
use service_core::presentation::http::request_logging::RequestLogging;
use service_core::presentation::http::security_headers::security_headers;
use service_core::presentation::http::{configure_routes, AppState};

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

fn test_state(verifier: Arc<dyn TokenVerifier>, is_development: bool) -> web::Data<AppState> {
    web::Data::new(AppState {
        health_service: HealthService::new(
            "rust-actix-api-test",
            DatabaseKind::Sqlite,
            Duration::from_secs(5),
            Arc::new(MemoryHealthRepository),
        ),
        token_verifier: verifier,
        is_development,
    })
}

#[actix_rt::test]
async fn health_returns_unified_success_envelope_and_request_id() {
    let app = test::init_service(
        App::new()
            .app_data(test_state(
                Arc::new(StaticTokenVerifier::new("secret-token")),
                false,
            ))
            .wrap(security_headers())
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;

    let req = test::TestRequest::get()
        .uri("/health")
        .insert_header(("x-request-id", "trace-actix-1"))
        .to_request();
    let resp = test::call_service(&app, req).await;

    assert_eq!(resp.status(), StatusCode::OK);
    assert_eq!(
        resp.headers()
            .get("x-content-type-options")
            .and_then(|v| v.to_str().ok()),
        Some("nosniff")
    );
    assert_eq!(
        resp.headers()
            .get("x-frame-options")
            .and_then(|v| v.to_str().ok()),
        Some("DENY")
    );
    assert_eq!(
        resp.headers()
            .get("referrer-policy")
            .and_then(|v| v.to_str().ok()),
        Some("no-referrer")
    );
    assert_eq!(
        resp.headers()
            .get("cross-origin-opener-policy")
            .and_then(|v| v.to_str().ok()),
        Some("same-origin")
    );
    assert!(resp.headers().get("x-powered-by").is_none());
    assert!(resp.headers().get("server").is_none());
    assert_eq!(
        resp.headers()
            .get("x-request-id")
            .and_then(|v| v.to_str().ok()),
        Some("trace-actix-1")
    );
    let body: Value = test::read_body_json(resp).await;
    assert_eq!(body["success"], true);
    assert_eq!(body["data"]["status"], "ok");
    assert_eq!(body["data"]["database"], "sqlite");
}

#[actix_rt::test]
async fn raw_ping_supports_envelope_opt_out() {
    let app = test::init_service(
        App::new()
            .app_data(test_state(
                Arc::new(StaticTokenVerifier::new("secret-token")),
                false,
            ))
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;

    let req = test::TestRequest::get().uri("/raw/ping").to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), StatusCode::OK);
    let bytes = test::read_body(resp).await;
    assert_eq!(std::str::from_utf8(&bytes).unwrap(), "pong");
}

#[actix_rt::test]
async fn validation_rejects_unknown_and_empty_fields_with_field_details() {
    let app = test::init_service(
        App::new()
            .app_data(test_state(
                Arc::new(StaticTokenVerifier::new("secret-token")),
                false,
            ))
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;

    let req = test::TestRequest::post()
        .uri("/api/v1/echo")
        .insert_header((header::CONTENT_TYPE, "application/json"))
        .set_payload(r#"{"message":"hi","extra":123}"#)
        .to_request();
    let resp = test::call_service(&app, req).await;
    assert_eq!(resp.status(), StatusCode::BAD_REQUEST);
    let body: Value = test::read_body_json(resp).await;
    assert_eq!(body["success"], false);
    assert_eq!(body["code"], "VALIDATION_ERROR");
    assert_eq!(body["path"], "/api/v1/echo");
    assert_eq!(body["details"][0]["field"], "extra");

    let empty_req = test::TestRequest::post()
        .uri("/api/v1/echo")
        .insert_header((header::CONTENT_TYPE, "application/json"))
        .set_payload(r#"{"message":"   "}"#)
        .to_request();
    let empty_resp = test::call_service(&app, empty_req).await;
    assert_eq!(empty_resp.status(), StatusCode::BAD_REQUEST);
    let empty_body: Value = test::read_body_json(empty_resp).await;
    assert_eq!(empty_body["details"][0]["field"], "message");
}

#[actix_rt::test]
async fn auth_and_role_guards_enforce_401_403_and_200() {
    let unauth_app = test::init_service(
        App::new()
            .app_data(test_state(
                Arc::new(StaticTokenVerifier::new("secret-token")),
                false,
            ))
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;
    let unauth_resp = test::call_service(
        &unauth_app,
        test::TestRequest::get().uri("/api/v1/admin/ping").to_request(),
    )
    .await;
    assert_eq!(unauth_resp.status(), StatusCode::UNAUTHORIZED);
    let unauth_body: Value = test::read_body_json(unauth_resp).await;
    assert_eq!(unauth_body["code"], "UNAUTHORIZED");

    let viewer_app = test::init_service(
        App::new()
            .app_data(test_state(Arc::new(ViewerTokenVerifier), false))
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;
    let forbidden_resp = test::call_service(
        &viewer_app,
        test::TestRequest::get()
            .uri("/api/v1/admin/ping")
            .insert_header((header::AUTHORIZATION, "Bearer viewer-token"))
            .to_request(),
    )
    .await;
    assert_eq!(forbidden_resp.status(), StatusCode::FORBIDDEN);
    let forbidden_body: Value = test::read_body_json(forbidden_resp).await;
    assert_eq!(forbidden_body["code"], "FORBIDDEN");

    let admin_app = test::init_service(
        App::new()
            .app_data(test_state(
                Arc::new(StaticTokenVerifier::new("secret-token")),
                false,
            ))
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;
    let ok_resp = test::call_service(
        &admin_app,
        test::TestRequest::get()
            .uri("/api/v1/admin/ping")
            .insert_header((header::AUTHORIZATION, "Bearer secret-token"))
            .to_request(),
    )
    .await;
    assert_eq!(ok_resp.status(), StatusCode::OK);
    let ok_body: Value = test::read_body_json(ok_resp).await;
    assert_eq!(ok_body["success"], true);
    assert_eq!(ok_body["data"]["actor_id"], "local-admin");
}

#[actix_rt::test]
async fn not_found_and_production_errors_never_leak_internal_details() {
    let app = test::init_service(
        App::new()
            .app_data(test_state(
                Arc::new(StaticTokenVerifier::new("secret-token")),
                false,
            ))
            .wrap(RequestLogging)
            .configure(configure_routes),
    )
    .await;
    let nf_resp = test::call_service(
        &app,
        test::TestRequest::get().uri("/api/v1/missing").to_request(),
    )
    .await;
    assert_eq!(nf_resp.status(), StatusCode::NOT_FOUND);
    let nf_body: Value = test::read_body_json(nf_resp).await;
    assert_eq!(nf_body["code"], "NOT_FOUND");
    assert_eq!(nf_body["path"], "/api/v1/missing");

    let prod_resp = AppError::from_service(
        ServiceError::Internal("db password leaked".to_owned()),
        "/api/v1/internal",
        false,
    )
    .error_response();
    assert_eq!(prod_resp.status(), StatusCode::INTERNAL_SERVER_ERROR);
    let bytes = actix_web::body::to_bytes(prod_resp.into_body()).await.unwrap();
    let prod_body: Value = serde_json::from_slice(&bytes).unwrap();
    assert_eq!(prod_body["code"], "INTERNAL_SERVER_ERROR");
    assert_eq!(prod_body["details"], Value::Null);
}
