import type { TemplateConfig } from "@zealakit/core/ecosystem";

export const templateList: TemplateConfig[] = [
  {
    id: "godot",
    name: "Godot 4 Game",
    label: "Godot 4 (GDScript, game/project.godot)",
    scope: "game",
    ecosystem: "godot",
    description:
      "Text-only Godot 4 starter with isolated game/ root, feature layout, and headless smoke test",
    path: "game/godot",
    srcDir: "game",
    devCommand: "godot --path game",
    structure: {
      requiredFiles: ["game/project.godot", "game/levels/main.tscn", "game/tests/test_smoke.gd"],
      forbiddenPaths: ["package.json"],
    },
  },
];
