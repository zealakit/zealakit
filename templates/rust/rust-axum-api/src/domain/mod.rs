use std::time::Duration;

use serde::Serialize;

use crate::error::ServiceError;

pub trait HealthRepository: Send + Sync {
    fn ping(&self, timeout: Duration) -> Result<bool, ServiceError>;
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct HealthReport {
    pub status: &'static str,
    pub service: String,
    pub database: &'static str,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AuthActor {
    pub id: String,
    pub roles: Vec<String>,
}

impl AuthActor {
    pub fn has_any_role(&self, allowed: &[&str]) -> bool {
        allowed.is_empty()
            || self
                .roles
                .iter()
                .any(|role| allowed.iter().any(|candidate| role == candidate))
    }
}
