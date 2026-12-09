import type { RecipeConfig, RecipeManifest } from "@zealakit/core/ecosystem";

type RustRecipeManifest = Extract<RecipeManifest, { ecosystem: "rust" }>;

type RustRecipeInput = Omit<RecipeConfig, "manifest" | "ecosystem"> &
  Partial<Omit<RustRecipeManifest, "ecosystem">>;

function defineRustRecipe(input: RustRecipeInput): RecipeConfig {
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

export default defineRustRecipe({
  id: "docker-rust",
  name: "Docker",
  hint: "Multi-stage Cargo release Dockerfile + .dockerignore (server, worker, and sidecar targets)",
  category: "infrastructure",
  supportedScopes: ["server", "infrastructure", "client"],
  exclusive: false,
});
