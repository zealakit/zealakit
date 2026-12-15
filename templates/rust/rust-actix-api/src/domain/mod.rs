use std::future::Future;
use std::pin::Pin;
use std::time::Duration;

use serde::Serialize;

use crate::error::ServiceError;

pub type PingFuture<'a> = Pin<Box<dyn Future<Output = Result<bool, ServiceError>> + Send + 'a>>;

pub trait HealthRepository: Send + Sync {
    fn ping(&self, timeout: Duration) -> PingFuture<'_>;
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
    pub permissions: Vec<String>,
}

impl AuthActor {
    pub fn has_any_role(&self, allowed: &[&str]) -> bool {
        allowed.is_empty()
            || self
                .roles
                .iter()
                .any(|role| allowed.iter().any(|candidate| role == candidate))
    }

    pub fn has_permission(&self, required: &str) -> bool {
        self.permissions.iter().any(|p| p == required)
    }
}

pub trait TokenVerifier: Send + Sync {
    fn verify(&self, token: &str) -> Option<AuthActor>;
}
