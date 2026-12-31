import { cancel, confirm, intro, multiselect, outro, select, text } from "@clack/prompts";
import {
  DEFAULT_TEMPLATE_ID,
  getAllTemplateIds,
  getManifestAdapter,
  getStepInitialValue,
  getStepOptions,
  getTemplate,
  type PromptStep,
  resolveRecipeDependencies,
  type ScaffoldConfig,
  shouldRunStep,
  STEPS_BY_SCOPE,
  type TemplateConfig,
  withDefaultRecipes,
} from "@zealakit/core/internal";
import pc from "picocolors";

import { unwrapPrompt } from "./cli-helpers.js";
import {
  defaultRecipeIdsForScope,
  formatSelectionSummary,
  recipeOptionHint,
  templateOptionHint,
  templateOptionLabel,
} from "./prompt-labels.js";

const NONE = "none";

/** Resolves to `null` (after printing "Cancelled.") when the user aborts. */
async function ask<T>(prompt: Promise<T>): Promise<Exclude<T, symbol> | null> {
  return unwrapPrompt(await prompt) as Exclude<T, symbol> | null;
}

/** Returns chosen recipe ids, `[]` for none/skipped, or `null` on cancel. */
async function runStep(step: PromptStep, template: TemplateConfig): Promise<string[] | null> {
  const options = getStepOptions(step, template);
  const [first] = options;
  if (!first) {
    return [];
  }

  if (step.notice) {
    console.log(pc.yellow(`  ${step.notice}`));
  }

  if (step.kind === "confirm") {
    const accepted = await ask(confirm({ message: step.message, initialValue: false }));
    return accepted === null ? null : accepted ? [first.id] : [];
  }

  if (step.kind === "multiselect") {
    const picked = await ask(
      multiselect<string>({
        message: step.message,
        options: options.map((recipe) => {
          const hint = recipeOptionHint(recipe);
          const entry: { value: string; label: string; hint?: string } = {
            value: recipe.id,
            label: recipe.name,
          };
          if (hint) entry.hint = hint;
          return entry;
        }),
        initialValues: [],
        required: false,
      }),
    );
    return picked === null ? null : picked;
  }

  const initialValue = getStepInitialValue(step, options) ?? NONE;
  const choice = await ask(
    select<string>({
      message: step.message,
      options: [
        ...options.map((recipe) => {
          const hint = recipeOptionHint(recipe);
          const entry: { value: string; label: string; hint?: string } = {
            value: recipe.id,
            label: recipe.name,
          };
          if (hint) entry.hint = hint;
          return entry;
        }),
        { value: NONE, label: step.noneLabel },
      ],
      initialValue,
    }),
  );
  return choice === null ? null : choice === NONE ? [] : [choice];
}

async function promptRecipes(template: TemplateConfig): Promise<string[] | null> {
  const defaults = defaultRecipeIdsForScope(
    template.scope,
    template.ecosystem ?? "node",
    template.uiFramework ?? null,
  );
  if (defaults.length > 0) {
    console.log(
      pc.dim(
        `  Auto-included for ${template.scope}: ${defaults.join(", ")} (not shown in prompts)`,
      ),
    );
  }

  const recipeIds: string[] = [];
  for (const step of STEPS_BY_SCOPE[template.scope]) {
    if (!shouldRunStep(step, recipeIds)) {
      continue;
    }
    const pickedIds = await runStep(step, template);
    if (pickedIds === null) {
      return null;
    }
    recipeIds.push(...pickedIds);
  }
  if (template.scope === "server" || template.scope === "infrastructure") {
    console.log(
      pc.dim(
        "  Opt-in protocols (eventbus, grpc, realtime, graphql): pass -w <protocol> or run `zealakit add <protocol>`.",
      ),
    );
  }
  return recipeIds;
}

async function promptProjectName(template: TemplateConfig): Promise<string | null> {
  const adapter = getManifestAdapter(template.ecosystem);
  return ask(
    text({
      message: "What is your project name?",
      placeholder: "my-app",
      validate: (value) => {
        const name = value?.trim() ?? "";
        const check = adapter.validateProjectName(name);
        if (!check.valid) {
          return check.errors[0] ?? "Invalid project name.";
        }
      },
    }),
  );
}

async function promptTemplate(): Promise<string | null> {
  return ask(
    select<string>({
      message: "Select a base template:",
      options: getAllTemplateIds().map((id) => {
        const template = getTemplate(id);
        if (!template) {
          return { value: id, label: id };
        }
        return {
          value: id,
          label: templateOptionLabel(template),
          hint: templateOptionHint(template),
        };
      }),
      initialValue: DEFAULT_TEMPLATE_ID,
    }),
  );
}

export type InteractivePromptOptions = {
  projectName?: string;
  templateId?: string;
};

export async function runInteractivePrompts(
  initial: InteractivePromptOptions = {},
): Promise<ScaffoldConfig | null> {
  intro(`${pc.bgCyan(pc.black(" zealakit "))} Recipe-based scaffolding`);

  const templateId = initial.templateId ?? (await promptTemplate());
  const template = templateId ? getTemplate(templateId) : undefined;
  if (!template) {
    cancel("Cancelled.");
    return null;
  }

  const projectName = initial.projectName ?? (await promptProjectName(template));
  if (projectName === null) {
    return null;
  }

  const picked = await promptRecipes(template);
  if (picked === null) {
    return null;
  }

  const withDefaults = withDefaultRecipes(
    template.scope,
    picked,
    template.ecosystem ?? "node",
    template.uiFramework ?? null,
  );
  const resolved = resolveRecipeDependencies(withDefaults);
  const recipeIds = resolved.ok ? resolved.recipeIds : withDefaults;
  const selectedSet = new Set(picked);
  const autoInjectedIds = recipeIds.filter((id) => !selectedSet.has(id));

  const summary = formatSelectionSummary({
    projectName,
    template,
    selectedIds: picked,
    autoInjectedIds,
  });
  console.log(
    `\n${pc.bold("Summary")}\n${summary
      .split("\n")
      .map((line) => `  ${line}`)
      .join("\n")}\n`,
  );

  const shouldProceed = await ask(confirm({ message: "Start scaffolding?", initialValue: true }));
  if (!shouldProceed) {
    if (shouldProceed === false) {
      cancel("Cancelled.");
    }
    return null;
  }

  outro(pc.green("Creating project..."));
  return { projectName, templateId: template.id, recipeIds };
}
