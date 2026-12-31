from pydantic import BaseModel, Field, field_validator


class EventRecord(BaseModel):
    account_id: str = Field(min_length=1)
    cohort: str = Field(min_length=1)
    amount: float = Field(ge=0)

    @field_validator("account_id", "cohort", mode="before")
    @classmethod
    def strip_text(cls, value: object) -> str:
        return str(value).strip()


def validate_records(rows: list[dict[str, object]]) -> list[EventRecord]:
    """Validate and normalize raw ingested rows."""
    return [EventRecord.model_validate(row) for row in rows]
