use std::sync::OnceLock;

use async_graphql::{EmptyMutation, EmptySubscription, Object, Schema, SimpleObject};
use async_graphql_axum::{GraphQLRequest, GraphQLResponse};
use axum::extract::State;

use crate::error::ServiceError;
use crate::presentation::http::AppState;

#[derive(SimpleObject)]
pub struct HealthStatus {
    pub status: String,
}

pub struct QueryRoot;

#[Object]
impl QueryRoot {
    async fn health(&self, ctx: &async_graphql::Context<'_>) -> async_graphql::Result<HealthStatus> {
        let state = ctx.data::<AppState>()?;
        let report = state.health_service.check().await.map_err(|err| {
            let msg = match err {
                ServiceError::Internal(_) if !state.is_development => {
                    "Internal server error".to_owned()
                }
                other => other.to_string(),
            };
            async_graphql::Error::new(msg)
        })?;
        Ok(HealthStatus {
            status: report.status.to_owned(),
        })
    }
}

pub type AppSchema = Schema<QueryRoot, EmptyMutation, EmptySubscription>;

static SCHEMA_CACHE: OnceLock<AppSchema> = OnceLock::new();

pub fn build_schema(state: AppState) -> AppSchema {
    Schema::build(QueryRoot, EmptyMutation, EmptySubscription)
        .data(state)
        .finish()
}

/// Axum GraphQL handler (`POST /graphql`) delegating to `HealthService`.
pub async fn graphql_handler(
    State(state): State<AppState>,
    req: GraphQLRequest,
) -> GraphQLResponse {
    let schema = SCHEMA_CACHE.get_or_init(|| build_schema(state.clone()));
    schema.execute(req.into_inner()).await.into()
}
