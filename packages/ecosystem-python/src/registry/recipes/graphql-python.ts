import { appendEnvSection } from "@zealakit/core/ecosystem";
import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "graphql-python",
  name: "GraphQL (FastAPI + Strawberry)",
  hint: "Strawberry GraphQL router for FastAPI delegating to application services",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  dependencies: {
    "strawberry-graphql": ">=0.262.0",
  },
  fileTransforms: {
    "fastapi-api": [
      {
        file: "src/app/main.py",
        marker: "# zealakit-protocol-imports",
        insert: "from app.presentation.graphql.schema import graphql_router",
      },
      {
        file: "src/app/main.py",
        marker: "# zealakit-protocol-mounts",
        insert: '    app.include_router(graphql_router, prefix="/graphql")',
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
