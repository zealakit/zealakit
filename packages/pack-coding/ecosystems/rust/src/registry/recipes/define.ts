import type { RecipeConfig, RecipeManifest } from "@zealakit/core/ecosystem";

type RustRecipeManifest = Extract<RecipeManifest, { ecosystem: "rust" }>;

type RustRecipeInput = Omit<RecipeConfig, "manifest" | "ecosystem"> &
  Partial<Omit<RustRecipeManifest, "ecosystem">>;

export function defineRustRecipe(input: RustRecipeInput): RecipeConfig {
  const { crates, devCrates, ...rest } = input;
  return {
    ...rest,
    path: rest.path ?? `rust/${rest.id}`,
    ecosystem: "rust",
    manifest: {
      ecosystem: "rust",
      crates: crates ?? {},
      devCrates: devCrates ?? {},
    },
  };
}
