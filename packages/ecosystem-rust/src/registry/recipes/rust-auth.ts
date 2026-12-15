import fs from "node:fs";
import path from "node:path";

import { defineRustRecipe } from "./define.js";

function appendEnvLine(filePath: string, key: string, value: string): void {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf-8");
  const keyRe = new RegExp(`^\\s*${key}\\s*=`, "m");
  if (keyRe.test(content)) return;
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const suffix = content.endsWith("\n") ? "" : eol;
  fs.writeFileSync(filePath, `${content}${suffix}${key}=${value}${eol}`, "utf-8");
}

const DOMAIN_MOD_APPEND = "\npub mod auth;\n";
const APP_MOD_APPEND = "\npub mod auth_service;\n\npub use auth_service::AuthService;\n";
const INFRA_MOD_APPEND =
  "\npub mod auth_jwt;\n\npub use auth_jwt::{Argon2PasswordHasher, JwtTokenService, MemoryUserRepository};\n";

const AUTH_SERVICE_INIT = `    let jwt_service = match JwtTokenService::from_env(config.is_development()) {
        Ok(svc) => Arc::new(svc),
        Err(err) => {
            tracing::error!(error = %err, "invalid JWT configuration");
            std::process::exit(1);
        }
    };
    let auth_service = AuthService::new(
        Arc::new(MemoryUserRepository::default()),
        Arc::new(Argon2PasswordHasher),
        jwt_service.clone(),
    );`;

export default defineRustRecipe({
  id: "rust-auth",
  name: "Rust Auth (Argon2 + JWT)",
  hint: "Argon2 password hashing, HS256 JWT issuer/verifier, CurrentUser extractor & auth routes",
  category: "auth",
  supportedScopes: ["server"],
  exclusive: true,
  crates: {
    argon2: '{ version = "0.5", features = ["std"] }',
    jsonwebtoken: "9",
  },
  structure: {
    requiredFiles: [
      "src/domain/auth.rs",
      "src/application/auth_service.rs",
      "src/infrastructure/auth_jwt.rs",
      "src/presentation/http/auth_routes.rs",
    ],
    requiredEnvKeys: ["JWT_SECRET"],
  },
  fileTransforms: {
    "rust-axum-api": [
      { file: "src/domain/mod.rs", append: DOMAIN_MOD_APPEND },
      { file: "src/application/mod.rs", append: APP_MOD_APPEND },
      { file: "src/infrastructure/mod.rs", append: INFRA_MOD_APPEND },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /pub mod auth;/,
        replacement: "pub mod auth;\npub mod auth_routes;",
      },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /use crate::application::HealthService;/,
        replacement: "use crate::application::{AuthService, HealthService};",
      },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /pub struct AppState \{/,
        replacement: "pub struct AppState {\n    pub auth_service: AuthService,",
      },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /\.merge\(admin_routes\)/,
        replacement: ".merge(auth_routes::auth_router(&state))\n        .merge(admin_routes)",
      },
      {
        file: "src/main.rs",
        pattern: /use service_core::application::HealthService;/,
        replacement: "use service_core::application::{AuthService, HealthService};",
      },
      {
        file: "src/main.rs",
        pattern: /use service_core::infrastructure::\{/,
        replacement:
          "use service_core::infrastructure::{Argon2PasswordHasher, JwtTokenService, MemoryUserRepository, ",
      },
      {
        file: "src/main.rs",
        pattern: /, StaticTokenVerifier/,
        replacement: "",
      },
      {
        file: "src/main.rs",
        pattern: /    let state = AppState \{/,
        replacement: `${AUTH_SERVICE_INIT}\n\n    let state = AppState {\n        auth_service,`,
      },
      {
        file: "src/main.rs",
        pattern: /token_verifier: Arc::new\(StaticTokenVerifier::new\(config\.auth_token\.clone\(\)\)\),/,
        replacement: "token_verifier: jwt_service,",
      },
      {
        file: "tests/http_lifecycle.rs",
        pattern: /use service_core::application::HealthService;/,
        replacement: "use service_core::application::{AuthService, HealthService};",
      },
      {
        file: "tests/http_lifecycle.rs",
        pattern: /use service_core::infrastructure::\{MemoryHealthRepository, StaticTokenVerifier\};/,
        replacement:
          "use service_core::infrastructure::{Argon2PasswordHasher, JwtTokenService, MemoryHealthRepository, MemoryUserRepository, StaticTokenVerifier};",
      },
      {
        file: "tests/http_lifecycle.rs",
        pattern: /fn test_state\(verifier: Arc<dyn TokenVerifier>, is_development: bool\) -> AppState \{\n    AppState \{/,
        replacement: `fn test_state(verifier: Arc<dyn TokenVerifier>, is_development: bool) -> AppState {
    let auth_service = AuthService::new(
        Arc::new(MemoryUserRepository::default()),
        Arc::new(Argon2PasswordHasher),
        Arc::new(JwtTokenService::new("test-secret", 3600)),
    );
    AppState {
        auth_service,`,
      },
    ],
    "rust-actix-api": [
      { file: "src/domain/mod.rs", append: DOMAIN_MOD_APPEND },
      { file: "src/application/mod.rs", append: APP_MOD_APPEND },
      { file: "src/infrastructure/mod.rs", append: INFRA_MOD_APPEND },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /pub mod auth;/,
        replacement: "pub mod auth;\npub mod auth_routes;",
      },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /use crate::application::HealthService;/,
        replacement: "use crate::application::{AuthService, HealthService};",
      },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /pub struct AppState \{/,
        replacement: "pub struct AppState {\n    pub auth_service: AuthService,",
      },
      {
        file: "src/presentation/http/mod.rs",
        pattern: /\.default_service\(web::route\(\)\.to\(not_found_handler\)\);/,
        replacement:
          ".configure(auth_routes::configure_auth_routes)\n        .default_service(web::route().to(not_found_handler));",
      },
      {
        file: "src/main.rs",
        pattern: /use service_core::application::HealthService;/,
        replacement: "use service_core::application::{AuthService, HealthService};",
      },
      {
        file: "src/main.rs",
        pattern: /use service_core::infrastructure::\{/,
        replacement:
          "use service_core::infrastructure::{Argon2PasswordHasher, JwtTokenService, MemoryUserRepository, ",
      },
      {
        file: "src/main.rs",
        pattern: /, StaticTokenVerifier/,
        replacement: "",
      },
      {
        file: "src/main.rs",
        pattern: /    let state = web::Data::new\(AppState \{/,
        replacement: `${AUTH_SERVICE_INIT}\n\n    let state = web::Data::new(AppState {\n        auth_service,`,
      },
      {
        file: "src/main.rs",
        pattern: /token_verifier: Arc::new\(StaticTokenVerifier::new\(config\.auth_token\.clone\(\)\)\),/,
        replacement: "token_verifier: jwt_service,",
      },
      {
        file: "tests/http_lifecycle.rs",
        pattern: /use service_core::application::HealthService;/,
        replacement: "use service_core::application::{AuthService, HealthService};",
      },
      {
        file: "tests/http_lifecycle.rs",
        pattern: /use service_core::infrastructure::\{MemoryHealthRepository, StaticTokenVerifier\};/,
        replacement:
          "use service_core::infrastructure::{Argon2PasswordHasher, JwtTokenService, MemoryHealthRepository, MemoryUserRepository, StaticTokenVerifier};",
      },
      {
        file: "tests/http_lifecycle.rs",
        pattern: /fn test_state\(verifier: Arc<dyn TokenVerifier>, is_development: bool\) -> web::Data<AppState> \{\n    web::Data::new\(AppState \{/,
        replacement: `fn test_state(verifier: Arc<dyn TokenVerifier>, is_development: bool) -> web::Data<AppState> {
    let auth_service = AuthService::new(
        Arc::new(MemoryUserRepository::default()),
        Arc::new(Argon2PasswordHasher),
        Arc::new(JwtTokenService::new("test-secret", 3600)),
    );
    web::Data::new(AppState {
        auth_service,`,
      },
    ],
  },
  finalize(targetDir) {
    appendEnvLine(path.join(targetDir, ".env"), "JWT_SECRET", "dev-local-jwt-secret-change-me");
    appendEnvLine(path.join(targetDir, ".env.example"), "JWT_SECRET", "");
  },
});
