pub mod gen {
    pub mod health_v1;
}

use crate::presentation::grpc::gen::health_v1::{HealthCheckRequest, HealthCheckResponse};

pub struct GrpcHealthService;

impl GrpcHealthService {
    pub async fn check(
        &self,
        _request: HealthCheckRequest,
    ) -> Result<HealthCheckResponse, tonic::Status> {
        Ok(HealthCheckResponse {
            status: "SERVING".to_owned(),
        })
    }
}
