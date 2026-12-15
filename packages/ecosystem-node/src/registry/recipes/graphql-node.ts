import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "graphql-node",
  name: "GraphQL (NestJS + Yoga)",
  hint: "GraphQL Yoga endpoint for NestJS NodeAdapter delegating to application services",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  packages: {
    "graphql-yoga": "^5.13.0",
    graphql: "^16.10.0",
  },
  fileTransforms: {
    nest: [
      {
        file: "src/bootstrap/app.module.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { GraphqlController } from "../presentation/graphql/graphql.controller.js";',
      },
      {
        file: "src/bootstrap/app.module.ts",
        pattern: /controllers:\s*\[([^\]]+)\]/,
        replacement: (_match, inner: string) =>
          inner.includes("GraphqlController")
            ? `controllers: [${inner}]`
            : `controllers: [${inner.trim()}, GraphqlController]`,
      },
    ],
  },
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "GRAPHQL_PLAYGROUND",
      `# GraphQL
GRAPHQL_PLAYGROUND=false`,
    );
  },
});
