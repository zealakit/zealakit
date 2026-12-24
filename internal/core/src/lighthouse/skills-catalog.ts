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
    id: "analyze",
    name: "Unified Analysis",
    category: "product",
    version: "1.0.0",
    sourceRelPath: "progressive/analyze",
    targetDirName: "analyze",
    summary:
      "Unified offline discovery and business analysis (--focus brd|prd|gdd|all) producing brd.md, spec.md, prd.md, data-events.md, and optional gdd.md.",
    whenToUse: ["Starting a new product concept or writing REQ/NFR/EVT contracts and logical ERDs"],
    agentWorkflowHint: "Run `/zlk-analyze` or `zealakit analyze --focus all --json`.",
    tags: ["analyze", "discovery", "brd", "prd", "spec", "gdd", "erd", "ba"],
  },
  {
    id: "plan",
    name: "Analytic Planning",
    category: "workflow",
    version: "1.0.0",
    sourceRelPath: "progressive/plan",
    targetDirName: "plan",
    summary:
      "Produce single docs/product/plan.md or split docs/product/plans/<order>-<workstream>.md plans using system-design rubric and dry-run preview.",
    whenToUse: ["Translating approved brd.md/spec.md into executable phases before scaffolding"],
    agentWorkflowHint: "Run `/zlk-plan` or `zealakit plan --init --split --json`.",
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
  {
    id: "workflow",
    name: "Gated Workflow",
    category: "workflow",
    version: "1.0.0",
    sourceRelPath: "progressive/workflow",
    targetDirName: "workflow",
    summary:
      "Shared-analyze gated workflow across Software and Media/3D branches with selective 'none' steps, 'default model' fallback, and zero-folder default.",
    whenToUse: [
      "Running an end-to-end gated flow across analyze, design, plan, coding/media, review, and commit",
      "Selecting only a subset of workflow stages without creating .zlak-flow/ dotfiles",
    ],
    agentWorkflowHint: "Run `/zlk-workflow` or `zealakit workflow --dry-run --json`.",
    tags: ["workflow", "orchestration", "gates", "analyze", "review", "media"],
  },
  {
    id: "terse-chat",
    name: "Terse Chat",
    category: "workflow",
    version: "1.0.0",
    sourceRelPath: "progressive/terse-chat",
    targetDirName: "terse-chat",
    summary:
      "Chat-only concise response rules preserving verbatim file writes, negations, literals, and full-prose bypass on warnings, gates, and detail requests.",
    whenToUse: [
      "Reducing conversational output tokens without compressing code, docs, specs, plans, or commits",
      "Keeping security warnings, confirmation prompts, and detailed explanations in full prose",
    ],
    agentWorkflowHint:
      "Install via `zealakit skill add terse-chat` when opting into standalone chat-only conciseness guidance.",
    tags: ["terse", "concise", "brief", "chat", "tokens", "communication"],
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
