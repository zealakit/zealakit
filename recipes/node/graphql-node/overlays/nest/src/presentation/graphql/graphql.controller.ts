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
  async handle(
    @Req() req: IncomingMessage & { body?: unknown; originalUrl?: string },
    @Res() res: ServerResponse,
  ): Promise<void> {
    if (req.body !== undefined && req.method !== "GET" && req.method !== "HEAD") {
      const protocol = "http";
      const host = req.headers.host ?? "localhost";
      const url = new URL(req.originalUrl ?? req.url ?? "/api/graphql", `${protocol}://${host}`);
      const headers = new Headers();
      for (const [key, val] of Object.entries(req.headers)) {
        if (typeof val === "string") headers.set(key, val);
        else if (Array.isArray(val)) headers.set(key, val.join(", "));
      }
      const bodyStr = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      const webRes = await yoga.fetch(
        new Request(url, {
          method: req.method,
          headers,
          body: bodyStr,
        }),
      );
      res.statusCode = webRes.status;
      webRes.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const responseText = await webRes.text();
      res.end(responseText);
      return;
    }
    await yoga.handle(req, res);
  }
}
