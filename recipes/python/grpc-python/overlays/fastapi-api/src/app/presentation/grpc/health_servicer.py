from app.presentation.grpc.gen.health_pb2 import HealthCheckRequest, HealthCheckResponse
from app.presentation.grpc.gen.health_pb2_grpc import HealthServiceServicer


class GrpcHealthServicer(HealthServiceServicer):
    async def Check(
        self,
        _request: HealthCheckRequest,
        _context: object = None,
    ) -> HealthCheckResponse:
        return HealthCheckResponse(status="SERVING")
