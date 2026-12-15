import { All, Controller, Req, Res } from "@nestjs/common";
import { createSchema, createYoga } from "graphql-yoga";
import type { IncomingMessage, ServerResponse } from "node:http";

import { SkipTransform } from "../http/decorators/skip-transform.decorator.js";

const schema = createSchema({
  typeDefs: /* GraphQL */ `
    type HealthStatus {
      status: String!
    }

    type Query {
      health: HealthStatus!
    }
  `,
  resolvers: {
    Query: {
      health: () => ({ status: "ok" }),
    },
  },
});

const yoga = createYoga({
  schema,
  graphqlEndpoint: "/api/graphql",
  graphiql: process.env.GRAPHQL_PLAYGROUND === "true",
});

@Controller("graphql")
@SkipTransform()
export class GraphqlController {
  @All()
  async handle(@Req() req: IncomingMessage, @Res() res: ServerResponse): Promise<void> {
    await yoga.handle(req, res);
  }
}
