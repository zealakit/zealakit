"""Pre-generated offline-safe protobuf messages. Regenerate via scripts/gen-proto.sh."""

from dataclasses import dataclass


@dataclass(slots=True)
class HealthCheckRequest:
    service: str = ""


@dataclass(slots=True)
class HealthCheckResponse:
    status: str = "SERVING"
