import type { TemplateConfig } from "@zealakit/core/ecosystem";

/** Python base templates (registered in interactive picker order). */
export const templateList: TemplateConfig[] = [
  {
    id: "fastapi-api",
    name: "FastAPI",
    label: "FastAPI + Python",
    scope: "server",
    ecosystem: "python",
    description:
      "FastAPI service with DDD-inspired layers, pydantic-settings, pytest and ruff (managed with uv)",
    path: "python/fastapi-api",
    devCommand: "uv run uvicorn app.main:app --reload --app-dir src",
  },
  {
    id: "python-worker",
    name: "Python worker",
    label: "Python background worker",
    scope: "infrastructure",
    ecosystem: "python",
    description:
      "asyncio background worker with graceful shutdown, pytest and ruff (managed with uv)",
    path: "python/python-worker",
    devCommand: "uv run python -m app.main",
  },
  {
    id: "py-analytics",
    name: "Python Analytics",
    label: "Python Data Analytics / ETL",
    scope: "infrastructure",
    ecosystem: "python",
    description:
      "Lean ETL & analytics pipeline (ingest, validate, metrics, outputs) with pytest and ruff (managed with uv)",
    path: "python/py-analytics",
    devCommand: "uv run python -m app.main",
  },
  {
    id: "py-ai-rag",
    name: "Python AI RAG",
    label: "Python AI / RAG Workflow",
    scope: "server",
    ecosystem: "python",
    description:
      "Lean RAG & LLM workflow (providers, ingestion, retrieval, prompts, evals) with pytest and ruff (managed with uv)",
    path: "python/py-ai-rag",
    devCommand: "uv run python -m app.main",
  },
  {
    id: "py-ai-agent",
    name: "Python AI Agent",
    label: "Python AI Agent & Tool-Use",
    scope: "server",
    ecosystem: "python",
    description:
      "Lean AI agent runtime (tools, state, guardrails, tracing, runner) with pytest and ruff (managed with uv)",
    path: "python/py-ai-agent",
    devCommand: "uv run python -m app.main",
  },
  {
    id: "py-ml-inference",
    name: "Python ML Inference",
    label: "Python Tabular & Batch Inference",
    scope: "server",
    ecosystem: "python",
    description:
      "Lean tabular ML inference service (shared features, artifacts, batch scoring) with pytest and ruff (managed with uv)",
    path: "python/py-ml-inference",
    devCommand: "uv run python -m app.main",
  },
];
