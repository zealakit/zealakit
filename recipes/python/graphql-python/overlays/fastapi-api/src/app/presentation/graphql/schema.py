import os

import strawberry
from strawberry.fastapi import GraphQLRouter


@strawberry.type
class HealthStatus:
    status: str


@strawberry.type
class Query:
    @strawberry.field
    def health(self) -> HealthStatus:
        return HealthStatus(status="ok")


schema = strawberry.Schema(query=Query)
graphql_router = GraphQLRouter(
    schema,
    graphql_ide="graphiql" if os.getenv("GRAPHQL_PLAYGROUND", "false").lower() == "true" else None,
)
