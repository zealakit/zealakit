from dataclasses import dataclass


@dataclass(frozen=True)
class LinearModelArtifact:
    weights: tuple[float, float, float]
    bias: float


_cached_artifact: LinearModelArtifact | None = None


def get_model_artifact() -> LinearModelArtifact:
    """Singleton loader for the model artifact."""
    global _cached_artifact
    if _cached_artifact is None:
        _cached_artifact = LinearModelArtifact(weights=(0.02, 0.005, 0.1), bias=-0.5)
    return _cached_artifact
