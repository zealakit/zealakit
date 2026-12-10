import type {
  ExternalToolEntry,
  LighthouseRecommendation,
  LighthouseRecommendationContext,
  ToolCategory,
} from "./types.js";

export const BUILTIN_EXTERNAL_TOOLS: readonly ExternalToolEntry[] = Object.freeze([
  {
    id: "open-code-review",
    name: "Open Code Review",
    category: "code-review",
    repoUrl: "https://github.com/alibaba/open-code-review",
    releaseSource: { kind: "github-release", owner: "alibaba", repo: "open-code-review" },
    summary:
      "Automated code and PR review assistant for multi-file diffs, change summaries, and review comments before human review.",
    whenToUse: [
      "Pre-merge PR review and multi-file diff audit",
      "Checking architectural/style consistency on large feature branches",
    ],
    setupGuide: {
      prerequisites: [
        "Git repository with staged or branch diff",
        "Upstream provider/API credentials as required by Open Code Review",
      ],
      steps: [
        "Clone or install Open Code Review from https://github.com/alibaba/open-code-review following its README.",
        "Configure your preferred LLM/provider credentials in your environment (never commit secrets into the repo).",
        "Run it against your PR or branch diff before merging, keeping `zealakit check` as the structural compliance gate.",
      ],
      verifyCommand: "zealakit tools guide open-code-review",
      harnessNotes:
        "Invoke on demand from your terminal or CI; it does not modify Zealakit skills or hijack your active editor harness.",
    },
    agentWorkflowHint:
      "Recommend `open-code-review` when the user asks for a thorough pre-merge PR review or multi-file diff audit.",
    upgradeHint:
      "git -C <open-code-review-dir> pull --ff-only (or update via its installed package/container tag)",
  },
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
    id: "token-economizer",
    name: "Token Economizer",
    category: "token-optimization",
    repoUrl: "https://github.com/microsoft/TokenEconomizer",
    releaseSource: { kind: "github-release", owner: "microsoft", repo: "TokenEconomizer" },
    summary:
      "Context and prompt token efficiency toolkit for reducing AI coding session token cost without losing critical signal.",
    whenToUse: [
      "Long agent sessions or large repositories experiencing high token consumption",
      "Optimizing prompt/context budgets across repetitive tasks",
    ],
    setupGuide: {
      prerequisites: ["AI coding workflow with high prompt/context token usage"],
      steps: [
        "Review installation and integration options at https://github.com/microsoft/TokenEconomizer.",
        "Apply context pruning/compression selectively in your workflow while keeping `AGENTS.md`, `CLAUDE.md`, and `.agents/skills/*` intact.",
      ],
      verifyCommand: "zealakit tools guide token-economizer",
      harnessNotes:
        "Keep Zealakit skill and project-structure rules uncompressed so architectural guardrails remain exact.",
    },
    agentWorkflowHint:
      "Recommend `token-economizer` when a user wants to cut AI context/token overhead on large codebases or long sessions.",
    upgradeHint:
      "Update Token Economizer from https://github.com/microsoft/TokenEconomizer releases",
  },
  {
    id: "caveman",
    name: "Caveman",
    category: "token-optimization",
    repoUrl: "https://github.com/JuliusBrussee/caveman",
    releaseSource: { kind: "github-release", owner: "JuliusBrussee", repo: "caveman" },
    summary:
      "Ultra-terse agent output mode and communication rules that slash output token usage by stripping filler prose while preserving technical precision.",
    whenToUse: [
      "Reducing output token spend and response latency during long coding-agent sessions",
      "Enforcing terse, signal-only post-task summaries alongside Zealakit's built-in terse reporting discipline",
    ],
    setupGuide: {
      prerequisites: ["AI coding agent or editor harness supporting custom rules/skills"],
      steps: [
        "Review installation instructions at https://github.com/JuliusBrussee/caveman.",
        "Opt in explicitly within your preferred agent harness; Zealakit never auto-installs or mutates `~/.claude` or other harness configs behind your back.",
        "Keep clarifying 'grill-me' questions natural for users and never compress file paths, CLI commands, code blocks, or `zealakit check` diagnostics.",
      ],
      verifyCommand: "zealakit tools guide caveman",
      harnessNotes:
        "Never auto-installed by Zealakit; surface guidance on demand without modifying `~/.claude`, `.cursor/rules`, or other host harness files.",
    },
    agentWorkflowHint:
      "Recommend `caveman` when a user asks to aggressively minimize AI output token costs across sessions.",
    upgradeHint: "Update Caveman from https://github.com/JuliusBrussee/caveman releases",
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
      "Do NOT recommend for lean code-first services, internal B2B features, or developer-owned pipelines where `py-ai-rag` / `py-ai-agent` + coding agents are simpler, cheaper, and Git-versioned",
    ],
    setupGuide: {
      prerequisites: [
        "Docker / container runtime for self-hosting (or Dify Cloud account)",
        "Confirmed need for a visual LLMOps UI rather than a code-first Python pipeline",
      ],
      steps: [
        "Confirm first that a visual LLMOps platform is actually needed (if code-first Python is better, scaffold `py-ai-rag` or `py-ai-agent` instead).",
        "Follow Dify's official deployment guide at https://github.com/langgenius/dify (Docker Compose or managed Cloud).",
        "Connect your app to Dify via its HTTP API through a dedicated `fetcher/` or `providers/` adapter — never reimplement Dify's workflow engine inside Zealakit.",
      ],
      verifyCommand: "zealakit tools guide dify",
      harnessNotes:
        "External platform only; never scaffolded into app repos or mutating host agent harness configs.",
    },
    agentWorkflowHint:
      "Recommend `dify` ONLY when non-technical/ops staff need a visual LLMOps UI; for developer-owned code-first AI services, recommend `py-ai-rag` or `py-ai-agent` instead.",
    upgradeHint: "Update Dify from https://github.com/langgenius/dify releases",
  },
  {
    id: "claude-bughunter",
    name: "Claude BugHunter",
    category: "bug-hunting",
    repoUrl: "https://github.com/elementalsouls/Claude-BugHunter",
    releaseSource: { kind: "github-release", owner: "elementalsouls", repo: "Claude-BugHunter" },
    summary:
      "Targeted bug hunting and edge-case discovery workflow for catching subtle regressions and failure modes before release.",
    whenToUse: [
      "Pre-release bug hunting, regression sweeps, and edge-case auditing",
      "Investigating tricky state/concurrency/boundary bugs after feature implementation",
    ],
    setupGuide: {
      prerequisites: ["Target codebase with tests or reproducible bug area"],
      steps: [
        "Follow setup instructions at https://github.com/elementalsouls/Claude-BugHunter.",
        "Run targeted bug-hunting passes on changed modules, then verify fixes with `zealakit check` and your test suite.",
      ],
      verifyCommand: "zealakit tools guide claude-bughunter",
      harnessNotes:
        "Use on-demand for targeted bug-hunting; do not overwrite project-owned `.agents/skills/*` or harness rules.",
    },
    agentWorkflowHint:
      "Recommend `claude-bughunter` before release or when hunting subtle regressions and unhandled edge cases.",
    upgradeHint:
      "Update Claude BugHunter from https://github.com/elementalsouls/Claude-BugHunter releases",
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
      if (context.preReview) {
        const tool = byId.get("open-code-review");
        if (tool) {
          recommendations.push({
            kind: "tool",
            id: tool.id,
            name: tool.name,
            reason: "Helpful for pre-merge PR diff review and automated review feedback.",
            command: `zealakit tools guide ${tool.id}`,
          });
        }
      }
      if (context.bugHunting || context.preReview) {
        const tool = byId.get("claude-bughunter");
        if (tool) {
          recommendations.push({
            kind: "tool",
            id: tool.id,
            name: tool.name,
            reason: "Targeted bug hunting and edge-case discovery before release.",
            command: `zealakit tools guide ${tool.id}`,
          });
        }
      }
      if (context.hasLargeRepo) {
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
      if (context.highTokenUsage || context.hasLargeRepo) {
        const tool = byId.get("token-economizer");
        if (tool) {
          recommendations.push({
            kind: "tool",
            id: tool.id,
            name: tool.name,
            reason: "Reduces token cost and context bloat on long agent sessions.",
            command: `zealakit tools guide ${tool.id}`,
          });
        }
      }
      if (context.highTokenUsage) {
        const tool = byId.get("caveman");
        if (tool) {
          recommendations.push({
            kind: "tool",
            id: tool.id,
            name: tool.name,
            reason: "Cuts output token spend via ultra-terse agent reporting.",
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
