# py-ai-rag

Lean Python RAG and LLM workflow service:

- `src/app/providers.py` — Adapter/Singleton ports for LLM, embeddings, and vector store
- `src/app/ingestion.py` — document cleaning & chunking
- `src/app/retrieval.py` — search, reranking, and context assembly
- `src/app/prompts.py` — prompt formatting & structured Pydantic outputs
- `src/app/evals.py` — lightweight accuracy & regression checks

## Run

```bash
uv sync --dev
uv run python -m app.main
uv run pytest
```
