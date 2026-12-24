from pydantic import BaseModel


class Chunk(BaseModel):
    doc_id: str
    index: int
    text: str


def chunk_document(doc_id: str, content: str, max_chars: int = 400) -> list[Chunk]:
    """Clean and split a document into bounded text chunks."""
    normalized = " ".join(content.split())
    if not normalized:
        return []
    return [
        Chunk(doc_id=doc_id, index=idx, text=normalized[pos : pos + max_chars])
        for idx, pos in enumerate(range(0, len(normalized), max_chars))
    ]
