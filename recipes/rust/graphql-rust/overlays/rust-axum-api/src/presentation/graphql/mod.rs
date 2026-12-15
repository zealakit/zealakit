use async_graphql::{EmptyMutation, EmptySubscription, Object, Schema, SimpleObject};
use async_graphql_axum::{GraphQLRequest, GraphQLResponse};
use axum::extract::State;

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
        let report = state
            .health_service
            .check()
            .map_err(|err| async_graphql::Error::new(err.to_string()))?;
        Ok(HealthStatus {
            status: report.status,
        })
    }
}

pub type AppSchema = Schema<QueryRoot, EmptyMutation, EmptySubscription>;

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
    let schema = build_schema(state);
    schema.execute(req.into_inner()).await.into()
}
