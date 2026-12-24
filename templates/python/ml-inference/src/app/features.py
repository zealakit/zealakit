from pydantic import BaseModel, Field


class RawObservation(BaseModel):
    tenure_months: float = Field(ge=0)
    monthly_spend: float = Field(ge=0)


def transform_features(row: RawObservation) -> list[float]:
    """Shared deterministic feature transform for training and serving."""
    spend_per_month_ratio = row.monthly_spend / max(row.tenure_months, 1.0)
    return [row.tenure_months, row.monthly_spend, spend_per_month_ratio]
