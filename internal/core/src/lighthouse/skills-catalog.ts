import path from "node:path";

import { getRegisteredProgressiveSkills } from "../registry/catalog.js";
import { getPackageRoot } from "../scaffold/paths.js";
import type { ProgressiveSkillEntry } from "./types.js";

export const BUILTIN_PROGRESSIVE_SKILLS: readonly ProgressiveSkillEntry[] = Object.freeze([
  {
    id: "design-patterns",
    name: "Design Patterns",
    category: "patterns",
    version: "1.1.0",
    sourceRelPath: "progressive/design-patterns",
    targetDirName: "design-patterns",
    summary:
      "Practical design patterns (Strategy, Adapter, Factory, Repository, State, Command) applied only when domain complexity earns them.",
    whenToUse: [
      "Growing conditional branches across strategies, providers, or payment/notification adapters",
      "Need to decouple domain rules from third-party libraries or complex state transitions",
    ],
    agentWorkflowHint:
      "Install via `zealakit skill add design-patterns` once domain logic outgrows simple helpers.",
    tags: ["patterns", "solid", "refactor", "oop", "typescript", "go", "python"],
  },
  {
    id: "system-design",
    name: "System Design",
    category: "architecture",
    version: "1.1.0",
    sourceRelPath: "progressive/system-design",
    targetDirName: "system-design",
    summary:
      "Pragmatic system architecture evolution & quantitative 6-dimension readiness rubric: modular monoliths, service/contract boundaries, caching, async queues, and database scaling.",
    whenToUse: [
      "Scoring a proposed architecture with the 6-dimension System Design Evaluation Rubric before scaffolding",
      "Single app outgrowing synchronous request/response into background jobs, caching, or split services",
      "Planning monorepo/polyrepo service boundaries, microservices-ready modules, idempotency, or high-traffic data flows",
    ],
    agentWorkflowHint:
      "Install via `zealakit skill add system-design` when evaluating pre-scaffold readiness or designing multi-service boundaries, queues, or scale-up architecture.",
    tags: [
      "architecture",
      "scaling",
      "caching",
      "queues",
      "contracts",
      "databases",
      "rubric",
      "topology",
      "evaluation",
    ],
  },
  {
    id: "grill-me",
    name: "Grill-Me",
    category: "patterns",
    version: "1.1.0",
    sourceRelPath: "progressive/grill-me",
    targetDirName: "grill-me",
    summary:
      "Focused pre-scaffold discovery gate (3–4 short multiple-choice questions with recommended defaults, including Zealakit Headless @zealakit/*) for underspecified prompts.",
    whenToUse: [
      "Prompt lacks platform, core feature scope, or storage details (e.g. 'create a todo app v2')",
      "Need fast 1-turn clarification before System Design & Tech Stack approval",
    ],
    agentWorkflowHint:
      "Install via `zealakit skill add grill-me` or run before `system-design` whenever requirements are underspecified.",
    tags: ["discovery", "clarification", "grill-me", "ui-kit", "pre-scaffold"],
  },
  {
    id: "brainstorm",
    name: "Analytic Brainstorm",
    category: "product",
    version: "1.0.0",
    sourceRelPath: "progressive/brainstorm",
    targetDirName: "brainstorm",
    summary:
      "Turn a rough idea into docs/product/brd.md, spec.md, and optional gdd.md with Executive Contract headers.",
    whenToUse: ["Starting a new software or game concept before design or coding"],
    agentWorkflowHint: "Run `/zlk-brainstorm` or `zealakit brainstorm --json`.",
    tags: ["brainstorm", "brd", "spec", "gdd", "analytic"],
  },
  {
    id: "analytic",
    name: "Analytic Specification",
    category: "product",
    version: "1.0.0",
    sourceRelPath: "progressive/analytic",
    targetDirName: "analytic",
    summary: "Produce structured PRD, logical ERD, and domain event contracts via core ba rules.",
    whenToUse: ["Defining REQ/NFR/EVT contracts, Given/When/Then criteria, or logical ERDs"],
    agentWorkflowHint: "Run `/zlk-analytic` or `zealakit analytic --json`.",
    tags: ["analytic", "prd", "data-events", "erd", "ba"],
  },
  {
    id: "plan",
    name: "Analytic Planning",
    category: "workflow",
    version: "1.0.0",
    sourceRelPath: "progressive/plan",
    targetDirName: "plan",
    summary: "Produce phased docs/product/plan.md using system-design rubric and dry-run preview.",
    whenToUse: ["Translating approved brd.md/spec.md into executable phases before scaffolding"],
    agentWorkflowHint: "Run `/zlk-plan` or `zealakit plan --json`.",
    tags: ["plan", "architecture", "phases", "workflow"],
  },
  {
    id: "review",
    name: "Analytic Review",
    category: "quality",
    version: "1.0.0",
    sourceRelPath: "progressive/review",
    targetDirName: "review",
    summary:
      "Audit workspace diffs, skills, and artifacts against spec.md/plan.md into review-report.md.",
    whenToUse: ["Auditing completed changes before shipping or merging"],
    agentWorkflowHint: "Run `/zlk-review` or `zealakit review --json`.",
    tags: ["review", "audit", "quality", "diff", "report"],
  },
]);

export function listProgressiveSkills(
  extraSkills: readonly ProgressiveSkillEntry[] = [],
): ProgressiveSkillEntry[] {
  const byId = new Map<string, ProgressiveSkillEntry>();
  for (const skill of BUILTIN_PROGRESSIVE_SKILLS) {
    byId.set(skill.id, { ...skill, source: skill.source ?? "lighthouse" });
  }
  // Registry-registered discipline skills override lighthouse builtins on matching id.
  for (const skill of getRegisteredProgressiveSkills()) {
    byId.set(skill.id, { ...skill, source: skill.source ?? "discipline" });
  }
  for (const skill of extraSkills) {
    byId.set(skill.id, { ...skill, source: skill.source ?? "lighthouse" });
  }
  return [...byId.values()];
}

export function getProgressiveSkill(
  id: string,
  extraSkills: readonly ProgressiveSkillEntry[] = [],
): ProgressiveSkillEntry | undefined {
  for (const skill of extraSkills) {
    if (skill.id === id) return { ...skill, source: skill.source ?? "lighthouse" };
  }
  for (const skill of getRegisteredProgressiveSkills()) {
    if (skill.id === id) return { ...skill, source: skill.source ?? "discipline" };
  }
  const builtin = BUILTIN_PROGRESSIVE_SKILLS.find((skill) => skill.id === id);
  return builtin ? { ...builtin, source: builtin.source ?? "lighthouse" } : undefined;
}

export function resolveKitSkillsRoot(kitRoot: string = getPackageRoot()): string {
  return path.join(kitRoot, "skills");
}

export function resolveBundledProgressiveSkillDir(
  skill: ProgressiveSkillEntry,
  kitSkillsRoot: string = resolveKitSkillsRoot(),
): string {
  return path.join(kitSkillsRoot, skill.sourceRelPath);
}
