from app.artifacts import get_model_artifact
from app.features import RawObservation, transform_features


def predict_score(row: RawObservation) -> float:
    artifact = get_model_artifact()
    vector = transform_features(row)
    score = sum(w * x for w, x in zip(artifact.weights, vector, strict=True)) + artifact.bias
    return round(score, 4)


def predict_batch(rows: list[RawObservation]) -> list[float]:
    return [predict_score(row) for row in rows]
