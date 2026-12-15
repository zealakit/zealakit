#[derive(Clone, Debug, PartialEq, Eq)]
pub struct HealthCheckRequest {
    pub service: String,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct HealthCheckResponse {
    pub status: String,
}
