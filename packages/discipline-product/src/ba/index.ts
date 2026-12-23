import type { ProgressiveSkillEntry } from "@zealakit/core/discipline";

export const BA_SKILL: ProgressiveSkillEntry = {
  id: "ba",
  name: "Business Analysis & Structured Specs",
  category: "product",
  discipline: "product",
  source: "discipline-product",
  version: "1.0.0",
  sourceRelPath: "disciplines/product/ba",
  targetDirName: "ba",
  summary:
    "Structured product/functional specifications (PRD, data dictionary, event contracts) with stable REQ/NFR/EVT IDs, Given/When/Then criteria, and Fact vs. Assumption separation.",
  whenToUse: [
    "Starting a repository or feature without a clear, unambiguous product/business description",
    "Authoring structured PRDs, data dictionaries, or domain/analytics event contracts with traceable requirements",
  ],
  agentWorkflowHint:
    "Install via `zealakit skill add ba` or trigger during the 1-turn pre-scaffold intake when product scope is underspecified.",
  docTypes: ["prd", "data-events"],
  templates: ["templates/prd.md", "templates/data-events.md"],
  tags: ["ba", "prd", "brd", "requirements", "gwt", "events", "data-dictionary", "product"],
};
