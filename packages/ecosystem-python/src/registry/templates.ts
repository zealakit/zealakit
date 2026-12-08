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
];
