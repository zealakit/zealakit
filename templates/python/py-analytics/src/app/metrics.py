from collections import defaultdict

from app.validate import EventRecord


def compute_cohort_totals(records: list[EventRecord]) -> dict[str, float]:
    """Aggregate total amount per cohort."""
    totals: dict[str, float] = defaultdict(float)
    for record in records:
        totals[record.cohort] += record.amount
    return dict(sorted(totals.items()))
