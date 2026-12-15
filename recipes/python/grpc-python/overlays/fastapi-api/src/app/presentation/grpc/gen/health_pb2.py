"""Pre-generated offline-safe protobuf messages. Regenerate via scripts/gen-proto.sh."""

from dataclasses import dataclass
import json


@dataclass(slots=True)
class HealthCheckRequest:
    service: str = ""

    def SerializeToString(self) -> bytes:
        return json.dumps({"service": self.service}).encode("utf-8")

    @classmethod
    def FromString(cls, data: bytes) -> "HealthCheckRequest":
        parsed = json.loads(data.decode("utf-8"))
        return cls(service=str(parsed.get("service", "")))


@dataclass(slots=True)
class HealthCheckResponse:
    status: str = "SERVING"

    def SerializeToString(self) -> bytes:
        return json.dumps({"status": self.status}).encode("utf-8")

    @classmethod
    def FromString(cls, data: bytes) -> "HealthCheckResponse":
        parsed = json.loads(data.decode("utf-8"))
        return cls(status=str(parsed.get("status", "SERVING")))
