import { defineRustRecipe } from "./define.js";

const MAIN_IMPORT = /use service_core::infrastructure::\{/;
const REPO_INIT_PATTERN = /Arc::new\(MemoryHealthRepository\),/;

const DB_BOOTSTRAP = `let health_repo = if config.database_url.is_empty() {
        Arc::new(MemoryHealthRepository) as Arc<dyn service_core::domain::HealthRepository>
    } else {
        match DatabasePool::connect(&config.database_url, config.request_timeout).await {
            Ok(pool) => {
                if let Err(err) = pool.migrate().await {
                    tracing::error!(error = %err, "database migration failed");
                    std::process::exit(1);
                }
                Arc::new(SqlxHealthRepository::new(pool))
            }
            Err(err) => {
                tracing::error!(error = %err, "database connection failed");
                std::process::exit(1);
            }
        }
    };`;

export default defineRustRecipe({
  id: "sqlx",
  name: "SQLx",
  hint: "Async SQLx pool, SQL migrations, seed & Postgres Compose (PostgreSQL + SQLite)",
  category: "orm",
  supportedScopes: ["server"],
  exclusive: true,
  crates: {
    sqlx: '{ version = "0.8", features = ["runtime-tokio", "tls-rustls", "postgres", "sqlite", "migrate"] }',
    tokio: '{ version = "1", features = ["macros", "rt-multi-thread"] }',
  },
  structure: {
    requiredFiles: [
      "docker-compose.yml",
      "migrations/0001_init.sql",
      "src/infrastructure/database.rs",
    ],
    requiredEnvKeys: ["DATABASE_URL"],
  },
  fileTransforms: {
    "rust-axum-api": [
      {
        file: "src/infrastructure/mod.rs",
        append: "\npub mod database;\npub use database::DatabasePool;\n",
      },
      {
        file: "src/infrastructure/mod.rs",
        pattern: /pub use health_repository::MemoryHealthRepository;/,
        replacement: "pub use health_repository::{MemoryHealthRepository, SqlxHealthRepository};",
      },
      {
        file: "src/main.rs",
        pattern: MAIN_IMPORT,
        replacement: "use service_core::infrastructure::{DatabasePool, SqlxHealthRepository, ",
      },
      {
        file: "src/main.rs",
        pattern: /    let state = AppState \{/,
        replacement: `    ${DB_BOOTSTRAP}\n\n    let state = AppState {`,
      },
      {
        file: "src/main.rs",
        pattern: REPO_INIT_PATTERN,
        replacement: "health_repo,",
      },
    ],
    "rust-actix-api": [
      {
        file: "src/infrastructure/mod.rs",
        append: "\npub mod database;\npub use database::DatabasePool;\n",
      },
      {
        file: "src/infrastructure/mod.rs",
        pattern: /pub use health_repository::MemoryHealthRepository;/,
        replacement: "pub use health_repository::{MemoryHealthRepository, SqlxHealthRepository};",
      },
      {
        file: "src/main.rs",
        pattern: MAIN_IMPORT,
        replacement: "use service_core::infrastructure::{DatabasePool, SqlxHealthRepository, ",
      },
      {
        file: "src/main.rs",
        pattern: /    let state = web::Data::new\(AppState \{/,
        replacement: `    ${DB_BOOTSTRAP}\n\n    let state = web::Data::new(AppState {`,
      },
      {
        file: "src/main.rs",
        pattern: REPO_INIT_PATTERN,
        replacement: "health_repo,",
      },
    ],
  },
});
