import { type FinalizeContext, writeStagedFile } from "@zealakit/core/ecosystem";
import { defineRecipe } from "./define.js";
import { renderNodeWorkflow } from "./github-actions-workflow.js";

export const WORKFLOW_FILE = ".github/workflows/ci.yml";

function writeWorkflow(targetDir: string, { config }: FinalizeContext): void {
  writeStagedFile(
    targetDir,
    WORKFLOW_FILE,
    renderNodeWorkflow({
      packageManager: config.packageManager ?? "npm",
      templateId: config.templateId,
      recipeIds: config.recipeIds,
    }),
  );
}

export default defineRecipe({
  id: "github-actions",
  name: "GitHub Actions",
  hint: "CI workflow: install, lint, test, build (follows your other recipes)",
  category: "ci",
  supportedScopes: "all",
  exclusive: true,
  finalize: writeWorkflow,
});
