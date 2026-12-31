import type { ProgressiveSkillEntry } from "@zealakit/core/discipline";

export const UXUI_SKILL: ProgressiveSkillEntry = {
  id: "uxui",
  name: "Code-Oriented UX/UI Specification",
  category: "product",
  discipline: "product",
  source: "discipline-product",
  version: "1.0.0",
  sourceRelPath: "disciplines/product/uxui",
  targetDirName: "uxui",
  summary:
    "Code-oriented web and app UX/UI specifications with 3 surface modes (operate/read/showcase), 2-tier ux-system + ux-spec split, Greenfield visual grill, and Refine audit workflow. Never generates design-tool files.",
  whenToUse: [
    "Greenfield web or app UI with no existing design (triggers visual direction + palette/polarity grill)",
    "Refining existing UI surfaces while preserving incumbent tokens, theme selectors, UI kits, and locales keys",
  ],
  agentWorkflowHint:
    "Install via `zealakit skill add uxui`. Read `reference.md` on demand for craft-floor refusals, surface-mode deltas, microcopy rules, and the Refine checklist.",
  docTypes: ["ux-system", "ux-spec"],
  templates: ["templates/ux-system.md", "templates/ux-spec.md"],
  tags: [
    "ux",
    "ui",
    "uxui",
    "ux-system",
    "design-system",
    "surface-mode",
    "design-tokens",
    "state-matrix",
    "a11y",
    "accessibility",
    "slot-map",
    "product",
  ],
};
