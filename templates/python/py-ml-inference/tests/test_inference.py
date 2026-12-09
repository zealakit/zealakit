from app.features import RawObservation
from app.inference import predict_batch


def test_batch_inference_smoke() -> None:
    scores = predict_batch(
        [
            RawObservation(tenure_months=10, monthly_spend=100),
            RawObservation(tenure_months=0, monthly_spend=0),
        ]
    )
    assert len(scores) == 2
    assert scores[0] > scores[1]
