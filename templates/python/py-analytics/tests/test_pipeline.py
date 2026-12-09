from app.main import run_pipeline


def test_pipeline_computes_cohort_totals() -> None:
    result = run_pipeline(
        [
            {"account_id": " 1 ", "cohort": "pro", "amount": 50},
            {"account_id": "2", "cohort": "pro", "amount": 25.5},
            {"account_id": "3", "cohort": "free", "amount": 0},
        ]
    )
    assert result == {"free": 0.0, "pro": 75.5}
