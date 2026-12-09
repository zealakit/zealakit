from app.ingestion import Chunk


def retrieve_top_k(query: str, chunks: list[Chunk], k: int = 3) -> list[Chunk]:
    """Keyword-overlap baseline retriever; swap for vector/hybrid adapter in providers."""
    terms = {word.lower() for word in query.split() if word}
    scored = sorted(
        chunks,
        key=lambda c: sum(1 for t in terms if t in c.text.lower()),
        reverse=True,
    )
    return scored[:k]


def assemble_context(chunks: list[Chunk]) -> str:
    return "\n\n".join(f"[{c.doc_id}#{c.index}] {c.text}" for c in chunks)
