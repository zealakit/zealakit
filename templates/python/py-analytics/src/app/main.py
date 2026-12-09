from app.metrics import compute_cohort_totals
from app.validate import validate_records


def run_pipeline(raw_rows: list[dict[str, object]]) -> dict[str, float]:
    """Run validate -> metrics over ingested records."""
    records = validate_records(raw_rows)
    return compute_cohort_totals(records)


if __name__ == "__main__":
    sample = [
        {"account_id": "a1", "cohort": "2026-01", "amount": 120.0},
        {"account_id": "a2", "cohort": "2026-01", "amount": 80.0},
    ]
    print(run_pipeline(sample))
