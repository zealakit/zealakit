use crate::error::ServiceError;
use crate::repositories::HealthRepository;
use crate::services::check_health;

pub fn handle_health<R: HealthRepository>(repo: &R) -> Result<String, ServiceError> {
    let status = check_health(repo)?;
    Ok(format!("{{\"status\":\"{status}\"}}"))
}
