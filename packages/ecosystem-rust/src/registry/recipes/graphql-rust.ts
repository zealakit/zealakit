import fs from "node:fs";
import path from "node:path";

import { defineRustRecipe } from "./define.js";

function appendEnvLine(filePath: string, key: string, value: string): void {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf-8");
  if (new RegExp(`^\\s*${key}\\s*=`, "m").test(content)) return;
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const suffix = content.endsWith("\n") ? "" : eol;
  fs.writeFileSync(filePath, `${content}${suffix}${key}=${value}${eol}`, "utf-8");
}

export default defineRustRecipe({
  id: "graphql-rust",
  name: "GraphQL (Axum + async-graphql)",
  hint: "async-graphql schema & Axum handler delegating to application services",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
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
    appendEnvLine(path.join(targetDir, ".env"), "GRAPHQL_PLAYGROUND", "false");
    appendEnvLine(path.join(targetDir, ".env.example"), "GRAPHQL_PLAYGROUND", "");
  },
});
