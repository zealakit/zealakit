from app.presentation.grpc.gen.health_pb2 import HealthCheckRequest, HealthCheckResponse


class GrpcHealthServicer:
    async def check(self, _request: HealthCheckRequest) -> HealthCheckResponse:
        return HealthCheckResponse(status="SERVING")
