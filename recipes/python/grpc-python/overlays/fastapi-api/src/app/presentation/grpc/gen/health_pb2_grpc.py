"""Pre-generated offline-safe gRPC servicer stub. Regenerate via scripts/gen-proto.sh."""

from . import health_pb2 as health__pb2


class HealthServiceServicer:
    async def Check(
        self,
        request: health__pb2.HealthCheckRequest,
        context: object,
    ) -> health__pb2.HealthCheckResponse:
        raise NotImplementedError("Method not implemented!")
