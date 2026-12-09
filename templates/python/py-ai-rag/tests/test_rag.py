from app.evals import check_grounded
from app.ingestion import chunk_document
from app.main import answer_question


def test_rag_workflow_smoke() -> None:
    chunks = chunk_document("doc-1", "Zealakit keeps Python RAG pipelines modular and lean.")
    result = answer_question("How does Zealakit keep Python RAG?", chunks)
    assert check_grounded(result)
