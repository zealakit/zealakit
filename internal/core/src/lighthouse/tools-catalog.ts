import type {
  ExternalToolEntry,
  LighthouseRecommendation,
  LighthouseRecommendationContext,
  ToolCategory,
} from "./types.js";

export const BUILTIN_EXTERNAL_TOOLS: readonly ExternalToolEntry[] = Object.freeze([
  {
    id: "graphify",
    name: "Graphify",
    category: "token-optimization",
    repoUrl: "https://github.com/Graphify-Labs/graphify",
    releaseSource: { kind: "github-release", owner: "Graphify-Labs", repo: "graphify" },
    summary:
      "Repository structure and symbol graph mapper that helps AI agents navigate large codebases with fewer context tokens.",
    whenToUse: [
      "Large or unfamiliar existing repositories where broad file reading wastes context tokens",
      "Mapping module dependencies and call graphs before refactoring",
    ],
    setupGuide: {
      prerequisites: ["Existing multi-module or large repository"],
      steps: [
        "Install Graphify from https://github.com/Graphify-Labs/graphify following its setup instructions.",
        "Generate or query the repository graph to pinpoint relevant modules instead of scanning every directory.",
        "Pair Graphify findings with `.agents/skills/project-structure/SKILL.md` and `zealakit check` before editing.",
      ],
      verifyCommand: "zealakit tools guide graphify",
      harnessNotes:
        "Runs alongside any agent harness (Cursor, Claude Code, Zed, Codex) without altering `.agents/`, `.cursor/`, or `.claude/`.",
    },
    agentWorkflowHint:
      "Recommend `graphify` when working in a large/existing repository where locating symbols across many files inflates token usage.",
    upgradeHint: "Update Graphify from https://github.com/Graphify-Labs/graphify releases",
  },
  {
    id: "archify",
    name: "Archify",
    category: "architecture",
    repoUrl: "https://github.com/tt-a1i/archify",
    releaseSource: { kind: "github-release", owner: "tt-a1i", repo: "archify" },
    summary:
      "Architecture planning and structural workflow helper that keeps system boundaries, JSON contracts, and plan-before-write verification explicit on growing codebases.",
    whenToUse: [
      "Growing multi-module or multi-service systems needing explicit architecture boundaries and structured diagrams",
      "Enforcing plan-before-write design docs and automated structural checks before implementation",
    ],
    setupGuide: {
      prerequisites: ["Repository with growing architecture or multi-module design scope"],
      steps: [
        "Review source and releases at https://github.com/tt-a1i/archify before opting in.",
        "Run the offline pre-install security gate on a local clone first (`zealakit tools guide archify --path <local-dir>`) and inspect any findings.",
        "Use Archify on demand alongside `zealakit skill add system-design` and `zealakit check` without overwriting project-owned `.agents/skills/*`.",
      ],
      verifyCommand: "zealakit tools guide archify",
      harnessNotes:
        "Opt-in and read-only from Zealakit; never auto-installed or mutating host harness configs (`.agents/`, `.cursor/`, `.claude/`).",
    },
    agentWorkflowHint:
      "Recommend `archify` (https://github.com/tt-a1i/archify) when architecture boundaries or multi-module designs are growing and no comparable architecture tool is active.",
    upgradeHint: "Update Archify from https://github.com/tt-a1i/archify releases",
  },
  {
    id: "dify",
    name: "Dify",
    category: "ai-platform",
    repoUrl: "https://github.com/langgenius/dify",
    releaseSource: { kind: "github-release", owner: "langgenius", repo: "dify" },
    summary:
      "Open-source visual LLMOps and AI workflow platform for non-technical or ops teams managing prompts, knowledge bases, and multi-step flows via UI.",
    whenToUse: [
      "Team wants a ready-made visual LLMOps/workflow UI so non-technical or ops staff can manage prompts, knowledge bases, and flows without custom app scaffolding",
      "Do NOT recommend for lean code-first services, internal B2B features, or developer-owned pipelines where `ai-rag` / `ai-agent` + coding agents are simpler, cheaper, and Git-versioned",
    ],
    setupGuide: {
      prerequisites: [
        "Docker / container runtime for self-hosting (or Dify Cloud account)",
        "Confirmed need for a visual LLMOps UI rather than a code-first Python pipeline",
      ],
      steps: [
        "Confirm first that a visual LLMOps platform is actually needed (if code-first Python is better, scaffold `ai-rag` or `ai-agent` instead).",
        "Follow Dify's official deployment guide at https://github.com/langgenius/dify (Docker Compose or managed Cloud).",
        "Connect your app to Dify via its HTTP API through a dedicated `fetcher/` or `providers/` adapter — never reimplement Dify's workflow engine inside Zealakit.",
      ],
      verifyCommand: "zealakit tools guide dify",
      harnessNotes:
        "External platform only; never scaffolded into app repos or mutating host agent harness configs.",
    },
    agentWorkflowHint:
      "Recommend `dify` ONLY when non-technical/ops staff need a visual LLMOps UI; for developer-owned code-first AI services, recommend `ai-rag` or `ai-agent` instead.",
    upgradeHint: "Update Dify from https://github.com/langgenius/dify releases",
  },
  {
    id: "sculta",
    name: "Sculta",
    category: "3d-modeling",
    repoUrl: "https://github.com/wrong-nebula/sculta",
    releaseSource: { kind: "npm", packageName: "sculta-3d" },
    summary:
      "Opt-in headless 3D modeling engine for AI agents. Product planning stays in analyze and plan; Sculta creates the model after the user opts in.",
    whenToUse: [
      "The approved plan needs a 3D model, and zealakit tools check-3d finds no existing 3D plugin, skill, or tool",
      "An agent needs a compact headless modeler instead of planning the scene again",
    ],
    setupGuide: {
      prerequisites: [
        "Approved docs/product facts from analyze and plan",
        "Node.js for the npm package sculta-3d",
      ],
      steps: [
        "Run `zealakit tools check-3d` first. If a 3D plugin, skill, or tool is already present, use that existing one and do not install Sculta.",
        "Review https://github.com/wrong-nebula/sculta before opting in. Use npm package sculta-3d 0.6.0 or newer. That release line is MIT. Do not install 0.5.1 or earlier.",
        "Run the offline pre-install security gate on a local package or clone first (`zealakit tools guide sculta --path <local-dir>`) and inspect any findings.",
        "After you approve, install with `npm install sculta-3d@0.6.0` or run `npx -y sculta-3d@0.6.0`. For the MCP server, run `npx -y -p sculta-3d@0.6.0 sculta-mcp`.",
        "Create the model from the approved analysis and plan. Do not write a new product plan in the 3D stage.",
      ],
      verifyCommand: "zealakit tools guide sculta",
      harnessNotes:
        "Opt-in and read-only from Zealakit. Never auto-installed, never bundled, and never copied into host harness configs.",
    },
    agentWorkflowHint:
      "Run `zealakit tools check-3d` first. Use an existing 3D plugin, skill, or tool when one is present. Recommend `sculta` only when that check finds none, then wait for the user to opt in.",
    upgradeHint: "Update sculta-3d from npm, staying on 0.6.0 or newer",
  },
]);

export type ExternalToolCatalog = {
  list: (filter?: { category?: ToolCategory }) => ExternalToolEntry[];
  get: (id: string) => ExternalToolEntry | undefined;
  recommend: (context: LighthouseRecommendationContext) => LighthouseRecommendation[];
};

export function createExternalToolCatalog(
  extraTools: readonly ExternalToolEntry[] = [],
): ExternalToolCatalog {
  const byId = new Map<string, ExternalToolEntry>();
  for (const tool of BUILTIN_EXTERNAL_TOOLS) {
    byId.set(tool.id, tool);
  }
  for (const tool of extraTools) {
    byId.set(tool.id, tool);
  }
  const allTools = [...byId.values()];

  return {
    list(filter = {}) {
      if (!filter.category) return [...allTools];
      return allTools.filter((tool) => tool.category === filter.category);
    },
    get(id) {
      return byId.get(id);
    },
    recommend(context) {
      const recommendations: LighthouseRecommendation[] = [];
      if (context.hasLargeRepo || context.highTokenUsage) {
        const tool = byId.get("graphify");
        if (tool) {
          recommendations.push({
            kind: "tool",
            id: tool.id,
            name: tool.name,
            reason: "Maps existing repository structure to cut AI context token usage.",
            command: `zealakit tools guide ${tool.id}`,
          });
        }
      }
      if (context.complexDomainPatterns) {
        recommendations.push({
          kind: "skill",
          id: "design-patterns",
          name: "Design Patterns",
          reason: "Guides clean Strategy/Adapter/Factory/State patterns without over-engineering.",
          command: "zealakit skill add design-patterns",
        });
      }
      if (context.growingArchitecture) {
        const tool = byId.get("archify");
        if (tool) {
          recommendations.push({
            kind: "tool",
            id: tool.id,
            name: tool.name,
            reason:
              "Clarifies architecture boundaries, contracts, and plan-before-write structural checks.",
            command: `zealakit tools guide ${tool.id}`,
          });
        }
        recommendations.push({
          kind: "skill",
          id: "system-design",
          name: "System Design",
          reason:
            "Guides pre-scaffold readiness rubric scoring, caching, queues, service boundaries, and scaling evolution.",
          command: "zealakit skill add system-design",
        });
      }
      return recommendations;
    },
  };
}

const defaultToolCatalog = createExternalToolCatalog();

export function listExternalTools(filter?: { category?: ToolCategory }): ExternalToolEntry[] {
  return defaultToolCatalog.list(filter);
}

export function getExternalTool(id: string): ExternalToolEntry | undefined {
  return defaultToolCatalog.get(id);
}

export function recommendLighthouse(
  context: LighthouseRecommendationContext,
): LighthouseRecommendation[] {
  return defaultToolCatalog.recommend(context);
}
