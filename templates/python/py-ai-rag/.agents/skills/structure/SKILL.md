---
name: structure
description: >-
  Module layout and scaling rules for py-ai-rag: config, errors, schemas,
  providers, ingestion, retrieval, prompts, evals.
---

# RAG Pipeline Structure

## 1. Canonical Directory Layout

Start with single-file modules under `src/app/` and promote any growing stage into a same-named package:

```text
src/app/
  config.py         # Centralized env/settings (model names, API keys, top-k)
  errors.py         # Typed RAG/provider exceptions
  schemas/          # Pydantic Chunk, RetrievedContext, RagAnswer contracts
  providers/        # Protocol adapters & Singleton clients (LLM, embeddings, vector store)
  ingestion/        # Document loading, cleaning, chunking (ingestion.py initially)
  retrieval/        # Search, reranking, context assembly (retrieval.py initially)
  prompts/          # Prompt templates & structured output schemas (prompts.py initially)
  evals/            # Offline accuracy & regression checks (evals.py initially)
  main.py           # Workflow entrypoint
tests/              # Mirrors src/app/ (test_rag.py, test_retrieval.py, test_evals.py)
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `schemas`, `errors`, `config` | stdlib, `pydantic` | `providers`, `ingestion`, `retrieval`, `prompts`, `evals` |
| `providers` | `config`, `errors`, `schemas`, vendor SDKs | `ingestion`, `retrieval`, `prompts`, `evals` |
| `ingestion` | `errors`, `schemas` | `providers`, `prompts`, vendor LLM/store SDKs |
| `retrieval` | `errors`, `schemas`, `providers` (ports only) | `prompts`, raw vendor SDK types |
| `prompts` | `errors`, `schemas` | `providers`, `ingestion`, `retrieval`, vendor SDKs |
| `evals` | `schemas`, `main` / stage outputs | mutating production stores |

Never leak OpenAI/Anthropic/vector-store SDK types out of `providers/`.

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** When a module exceeds **~200–250 lines** or supports **2+ providers/chunkers/rerankers**, promote `<stage>.py` into `<stage>/__init__.py` + submodules (e.g., `providers/__init__.py`, `providers/openai_llm.py`, `providers/qdrant_store.py`) preserving the public import path.
- **No dumping grounds:** Never create catch-all `helpers.py`, `misc/`, or `utils/` folders.

## 4. Boundary Data Contracts

- Use **Pydantic `BaseModel`** or **`@dataclass`** contracts (`Chunk`, `ScoredChunk`, `RagAnswer`) across every stage boundary.
- Never pass raw untyped `dict` payloads between `ingestion`, `retrieval`, `prompts`, and `evals`.

## 5. Config & Test Mirroring

- Centralize all environment variables (`LLM_MODEL`, `EMBEDDING_MODEL`, `LLM_API_KEY`) in `src/app/config.py`.
- Mirror `src/app/` stages under `tests/` using offline stub providers so `uv run pytest` needs zero network calls.
- Keep `system_prompt` and `user_prompt` strictly separated in `LLMProvider.complete(system_prompt, user_prompt)`, wrap retrieved chunks in `<retrieved_context>` with delimiter escaping in `assemble_context`, and include prompt-injection regression tests in `tests/`.
