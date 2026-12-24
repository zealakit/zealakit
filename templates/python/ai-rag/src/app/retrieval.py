from app.ingestion import Chunk

_FORBIDDEN_BIDI = {0x061C, *range(0x202A, 0x202F), *range(0x2066, 0x206A)}


def _is_safe_char(ch: str) -> bool:
    if ch in ("\n", "\t"):
        return True
    cp = ord(ch)
    if cp < 32 or (0x7F <= cp <= 0x9F):
        return False
    if cp in _FORBIDDEN_BIDI or (0xE0000 <= cp <= 0xE007F):
        return False
    return True


def _escape_context_text(text: str) -> str:
    cleaned = "".join(ch for ch in text if _is_safe_char(ch))
    return cleaned.replace("<", "&lt;").replace(">", "&gt;")


def retrieve_top_k(query: str, chunks: list[Chunk], k: int = 3) -> list[Chunk]:
    """Keyword-overlap baseline retriever; swap for vector/hybrid adapter in providers."""
    if k <= 0:
        return []
    terms = {word.lower() for word in query.split() if word}
    scored = sorted(
        chunks,
        key=lambda c: sum(1 for t in terms if t in c.text.lower()),
        reverse=True,
    )
    return scored[:k]


def assemble_context(chunks: list[Chunk]) -> str:
    body = "\n\n".join(
        f"[{_escape_context_text(c.doc_id)}#{c.index}] {_escape_context_text(c.text)}"
        for c in chunks
    )
    return f"<retrieved_context>\n{body}\n</retrieved_context>"
