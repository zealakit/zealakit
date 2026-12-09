from app.prompts import RagAnswer


def check_grounded(answer: RagAnswer) -> bool:
    """Lightweight regression check ensuring citations are non-empty when answering."""
    return bool(answer.answer.strip()) and len(answer.citations) > 0
