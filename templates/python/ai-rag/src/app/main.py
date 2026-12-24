from app.ingestion import Chunk
from app.prompts import RagAnswer, build_rag_prompt
from app.providers import get_llm_provider
from app.retrieval import assemble_context, retrieve_top_k


def answer_question(question: str, chunks: list[Chunk]) -> RagAnswer:
    top_chunks = retrieve_top_k(question, chunks)
    system_prompt, user_prompt = build_rag_prompt(question, assemble_context(top_chunks))
    raw = get_llm_provider().complete(system_prompt, user_prompt)
    return RagAnswer(
        answer=raw,
        citations=[f"{c.doc_id}#{c.index}" for c in top_chunks],
    )


if __name__ == "__main__":
    sample_chunks = [Chunk(doc_id="guide", index=0, text="Zealakit scaffolds lean Python apps.")]
    print(answer_question("What does Zealakit scaffold?", sample_chunks))
