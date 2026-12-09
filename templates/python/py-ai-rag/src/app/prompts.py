from pydantic import BaseModel


class RagAnswer(BaseModel):
    answer: str
    citations: list[str]


def build_rag_prompt(question: str, context: str) -> str:
    return (
        "Answer strictly from the provided context.\n\n"
        f"Context:\n{context}\n\n"
        f"Question: {question}"
    )
