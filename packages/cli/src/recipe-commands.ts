import fs from "node:fs";
import path from "node:path";

import {
  buildScaffoldPlan,
  ECOSYSTEMS,
  type EcosystemId,
  ExitCode,
  getAllTemplates,
  getRecipe,
  isRecipeCompatible,
  loadRecipeDirectory,
  planIsReady,
  RECIPE_DATA_SCHEMA_VERSION,
  registerRecipe,
  readProjectManifest,
  resolveRecipeCapability,
  stagePlan,
  withDefaultRecipes,
} from "@zealakit/core/internal";
import type { Command } from "commander";
import pc from "picocolors";

import { emitJson, emitJsonError } from "./json-output.js";
import { failDiagnostic, printInfo, printValidationErrors } from "./output.js";

type TemplateResult = { template: string; status: "ok" | "failed"; errors: string[] };

/** Stage the recipe on every compatible template; returns one result per template. */
function validateAgainstTemplates(recipeId: string): TemplateResult[] {
  const recipe = getRecipe(recipeId);
  if (!recipe) return [];
  const results: TemplateResult[] = [];
  for (const template of getAllTemplates()) {
    if (!isRecipeCompatible(recipe, template)) continue;
    const config = {
      projectName: "recipe-check",
      templateId: template.id,
      recipeIds: withDefaultRecipes(
        template.scope,
        [...(recipe.requiresAnyOf?.[0] ? [recipe.requiresAnyOf[0]] : []), recipeId],
        template.ecosystem,
        template.uiFramework ?? null,
      ),
    };
    const plan = buildScaffoldPlan(config, process.cwd(), { manifest: false });
    if (!planIsReady(plan)) {
      results.push({ template: template.id, status: "failed", errors: plan.blockers });
      continue;
    }
    try {
      stagePlan(plan).dispose();
      results.push({ template: template.id, status: "ok", errors: [] });
    } catch (error) {
      results.push({
        template: template.id,
        status: "failed",
        errors: [error instanceof Error ? error.message : String(error)],
      });
    }
  }
  return results;
}

function initRecipe(name: string, options: { dir?: string; ecosystem?: string }): void {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
    failDiagnostic(
      {
        title: "Invalid usage",
        reason: `Recipe name '${name}' must be lowercase letters, digits and dashes.`,
        resolution: "Run: zealakit recipe init my-recipe",
      },
      ExitCode.USAGE,
    );
  }
  const root = path.resolve(options.dir ?? name);
  if (fs.existsSync(root) && fs.readdirSync(root).length > 0) {
    printValidationErrors([`'${root}' already exists and is not empty.`]);
    process.exit(ExitCode.VALIDATION);
  }
  const requestedEcosystem = options.ecosystem ?? "node";
  if (!(ECOSYSTEMS as readonly string[]).includes(requestedEcosystem)) {
    failDiagnostic(
      {
        title: "Unknown ecosystem",
        reason: `Unsupported ecosystem '${requestedEcosystem}'.`,
        resolution: `Choose one of: ${ECOSYSTEMS.join(", ")}`,
      },
      ExitCode.USAGE,
    );
  }
  const ecosystem = requestedEcosystem as EcosystemId;
  fs.mkdirSync(path.join(root, "shared", "src"), { recursive: true });
  fs.mkdirSync(path.join(root, "scaffold"), { recursive: true });
  fs.mkdirSync(path.join(root, ".agents", "skills", name), { recursive: true });

  const branch =
    ecosystem === "go"
      ? { go: { modules: {} } }
      : ecosystem === "python"
        ? { python: { dependencies: {}, devDependencies: {} } }
        : ecosystem === "rust"
          ? { rust: { dependencies: {}, devDependencies: {} } }
          : ecosystem === "godot"
            ? { godot: { addons: {} } }
            : { npm: { dependencies: {}, devDependencies: {}, scripts: {} } };

  const recipe = {
    $schema: "https://unpkg.com/zealakit/schema/recipe.schema.json",
    schemaVersion: RECIPE_DATA_SCHEMA_VERSION,
    id: name,
    name,
    hint: "Describe what this recipe adds",
    category: "utils",
    supportedScopes:
      ecosystem === "node"
        ? ["client", "hybrid"]
        : ecosystem === "godot"
          ? ["game"]
          : ["server", "infrastructure"],
    ecosystem,
    exclusive: false,
    ...branch,
  };
  fs.writeFileSync(path.join(root, "recipe.json"), `${JSON.stringify(recipe, null, 2)}\n`);
  fs.writeFileSync(
    path.join(root, "shared", "src", `${name}.txt`),
    `Files under shared/ are copied into every project that uses this recipe.\n`,
  );
  fs.writeFileSync(
    path.join(root, "scaffold", "agent-entry.md"),
    `- **${name}:** [.agents/skills/${name}/SKILL.md](.agents/skills/${name}/SKILL.md) — what this recipe adds\n`,
  );
  fs.writeFileSync(
    path.join(root, ".agents", "skills", name, "SKILL.md"),
    `---\nname: ${name}\ndescription: Explain when to use ${name} and its conventions.\n---\n\n# ${name}\n\nDescribe the conventions an AI agent should follow.\n`,
  );
  printInfo(`${pc.green("✔")} Created recipe '${name}' in ${root}`);
  printInfo(
    `Next: edit recipe.json, then \`zealakit recipe validate ${path.relative(process.cwd(), root) || "."}\``,
  );
}

function validateRecipe(dir: string, options: { json?: boolean }): void {
  try {
    const loaded = loadRecipeDirectory(path.resolve(dir), { source: path.resolve(dir) });
    if (!loaded.ok) {
      if (options.json) emitJsonError("validation", loaded.errors);
      else printValidationErrors(loaded.errors);
      process.exit(ExitCode.VALIDATION);
    }
    const existing = getRecipe(loaded.recipe.id);
    if (existing && !existing.external) {
      const message = `Recipe id '${loaded.recipe.id}' collides with a built-in recipe.`;
      if (options.json) emitJsonError("validation", [message]);
      else printValidationErrors([message]);
      process.exit(ExitCode.VALIDATION);
    }
    registerRecipe(loaded.recipe);

    const results = validateAgainstTemplates(loaded.recipe.id);
    const failed = results.filter((result) => result.status === "failed");
    const ok = results.length > 0 && failed.length === 0;
    if (options.json) {
      const errorMessages =
        results.length === 0
          ? ["Recipe does not match any registered template."]
          : failed.flatMap((result) => result.errors);
      emitJson(
        ok
          ? { ok: true, recipe: loaded.recipe.id, templates: results }
          : {
              ok: false,
              recipe: loaded.recipe.id,
              templates: results,
              error: {
                code: "validation",
                messages: errorMessages,
              },
            },
      );
    } else {
      printInfo(
        `Recipe ${pc.cyan(loaded.recipe.id)} is valid data. Checked against ${results.length} compatible template(s):`,
      );
      for (const result of results) {
        printInfo(`  ${result.status === "ok" ? pc.green("✔") : pc.red("✖")} ${result.template}`);
        for (const error of result.errors) printInfo(pc.dim(`      ${error.split("\n")[0]}`));
      }
      if (results.length === 0) {
        printInfo(
          pc.yellow(
            "No template is compatible with this recipe (check supportedScopes, uiFrameworks and overlays).",
          ),
        );
      }
    }
    process.exit(ok ? ExitCode.OK : ExitCode.VALIDATION);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (options.json) emitJsonError("internal", [message]);
    else printValidationErrors([message]);
    process.exit(ExitCode.INTERNAL);
  }
}

/** `zealakit recipe init|validate` — author external (data-only) recipes. */
export function registerRecipeCommands(program: Command): void {
  const recipe = program
    .command("recipe")
    .description("Author external recipes (data-only folders with recipe.json)");

  recipe
    .command("resolve <intent>")
    .description("Find compatible recipes for a capability in an existing project")
    .option("--cwd <dir>", "Project root")
    .option("--json", "Machine-readable output")
    .action((intent: string, options: { cwd?: string; json?: boolean }) => {
      const project = readProjectManifest(path.resolve(options.cwd ?? process.cwd()));
      if (!project?.ok) {
        const message = "Choose a project root with a valid zealakit.json.";
        if (options.json) emitJsonError("validation", [message]);
        else printInfo(message);
        process.exitCode = ExitCode.VALIDATION;
        return;
      }
      const { template, recipes } = project.manifest;
      const result = resolveRecipeCapability(intent, template, recipes);
      if (options.json) emitJson(result);
      else {
        for (const item of result.eligible)
          printInfo(`${item.id} (${item.installed ? "installed" : "available"})`);
        for (const item of result.rejected) printInfo(`${item.id}: ${item.reasons.join(" ")}`);
        printInfo(result.nextAction);
      }
    });

  recipe
    .command("init <name>")
    .description("Create a recipe folder with recipe.json, shared/, scaffold/ and an agent skill")
    .option("--dir <dir>", "Target directory (default: ./<name>)")
    .option("--ecosystem <ecosystem>", "node (default), go, python, or rust")
    .action((name: string, options: { dir?: string; ecosystem?: string }) =>
      initRecipe(name, options),
    );

  recipe
    .command("validate <dir>")
    .description(
      "Check a recipe folder: schema, no symlinks/code, and staging against every compatible template",
    )
    .option("--json", "Machine-readable output")
    .action((dir: string, options: { json?: boolean }) => validateRecipe(dir, options));
}
