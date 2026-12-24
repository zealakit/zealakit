import { defineRustRecipe } from "./define.js";

const MAIN_IMPORT = /use service_core::infrastructure::\{/;
const REPO_INIT_PATTERN = /Arc::new\(MemoryHealthRepository\),/;

const DB_BOOTSTRAP = `let health_repo = if config.database_url.is_empty() {
        Arc::new(MemoryHealthRepository) as Arc<dyn service_core::domain::HealthRepository>
    } else {
        match connect_and_migrate(&config.database_url, config.request_timeout).await {
            Ok(conn) => Arc::new(SeaOrmHealthRepository::new(conn)),
            Err(err) => {
                tracing::error!(error = %err, "database connection or migration failed");
                std::process::exit(1);
            }
        }
    };`;

export default defineRustRecipe({
  id: "sea-orm",
  name: "SeaORM",
  hint: "Async SeaORM entities, SQL migrations, seed & Postgres Compose (PostgreSQL + SQLite)",
  category: "orm",
  supportedScopes: ["server"],
  exclusive: true,
  crates: {
    "sea-orm":
      '{ version = "1.1", features = ["sqlx-postgres", "sqlx-sqlite", "runtime-tokio-rustls", "macros"] }',
    tokio: '{ version = "1", features = ["macros", "rt-multi-thread"] }',
  },
  structure: {
    requiredFiles: [
      "docker-compose.yml",
      "migrations/0001_init.sql",
      "src/infrastructure/database.rs",
      "src/infrastructure/entity.rs",
    ],
    requiredEnvKeys: ["DATABASE_URL"],
  },
  fileTransforms: {
    "rust-axum-api": [
      {
        file: "src/infrastructure/mod.rs",
        append: "\npub mod database;\npub mod entity;\npub use database::connect_and_migrate;\n",
      },
      {
        file: "src/infrastructure/mod.rs",
        pattern: /pub use health_repository::MemoryHealthRepository;/,
        replacement: "pub use health_repository::{MemoryHealthRepository, SeaOrmHealthRepository};",
      },
      {
        file: "src/main.rs",
        pattern: MAIN_IMPORT,
        replacement: "use service_core::infrastructure::{connect_and_migrate, SeaOrmHealthRepository, ",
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
        append: "\npub mod database;\npub mod entity;\npub use database::connect_and_migrate;\n",
      },
      {
        file: "src/infrastructure/mod.rs",
        pattern: /pub use health_repository::MemoryHealthRepository;/,
        replacement: "pub use health_repository::{MemoryHealthRepository, SeaOrmHealthRepository};",
      },
      {
        file: "src/main.rs",
        pattern: MAIN_IMPORT,
        replacement: "use service_core::infrastructure::{connect_and_migrate, SeaOrmHealthRepository, ",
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
