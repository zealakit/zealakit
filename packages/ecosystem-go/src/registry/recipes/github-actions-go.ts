import { type FinalizeContext, writeStagedFile } from "@zealakit/core/ecosystem";
import { defineGoRecipe } from "./define.js";

export const WORKFLOW_FILE = ".github/workflows/ci.yml";

export type GoWorkflowContext = { recipeIds: readonly string[] };

/** Pure generator: same context in, same YAML out. */
export function renderGoWorkflow({ recipeIds }: GoWorkflowContext): string {
  const steps = [
    "      - uses: actions/checkout@v4",
    "      - uses: actions/setup-go@v5",
    "        with:",
    "          go-version-file: go.mod",
    "      - name: Download modules",
    "        run: go mod download",
    "      - name: Vet",
    "        run: go vet ./...",
    "      - name: Test",
    "        run: go test ./...",
    "      - name: Build",
    "        run: go build ./...",
  ];
  if (recipeIds.includes("docker-go")) {
    steps.push("      - name: Build Docker image", "        run: docker build -t app .");
  }
  return `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
${steps.join("\n")}
`;
}

function writeWorkflow(targetDir: string, { config }: FinalizeContext): void {
  writeStagedFile(targetDir, WORKFLOW_FILE, renderGoWorkflow({ recipeIds: config.recipeIds }));
}

export default defineGoRecipe({
  id: "github-actions-go",
  name: "GitHub Actions",
  hint: "CI workflow: go vet, go test, go build",
  category: "ci",
  supportedScopes: ["server", "infrastructure"],
  exclusive: true,
  finalize: writeWorkflow,
});
