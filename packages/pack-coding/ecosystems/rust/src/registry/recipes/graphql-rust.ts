import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRustRecipe } from "./define.js";

export default defineRustRecipe({
  id: "graphql-rust",
  name: "GraphQL (Axum + async-graphql)",
  hint: "async-graphql schema & Axum handler delegating to application services",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  crates: {
    "async-graphql": "7",
    "async-graphql-axum": "7",
  },
  fileTransforms: {
    "rust-axum-api": [
      {
        file: "src/presentation/mod.rs",
        append: "\npub mod graphql;\n",
      },
      {
        file: "src/presentation/http/mod.rs",
        marker: "// zealakit-protocol-routes",
        position: "before",
        insert: '.route("/graphql", post(crate::presentation::graphql::graphql_handler))',
      },
    ],
  },
  finalize(targetDir) {
    appendEnvSection(targetDir, "GRAPHQL_PLAYGROUND", "GRAPHQL_PLAYGROUND=false");
  },
});
