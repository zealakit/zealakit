use crate::error::ServiceError;
use crate::repositories::{HealthRepository, DEFAULT_CLIENT_TIMEOUT};

pub fn check_health<R: HealthRepository>(repo: &R) -> Result<&'static str, ServiceError> {
    if repo.ping(DEFAULT_CLIENT_TIMEOUT)? {
        Ok("ok")
    } else {
        Err(ServiceError::NotFound("health".to_owned()))
    }
}
