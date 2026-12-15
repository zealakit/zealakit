use serde::Serialize;

use crate::domain::AuthActor;
use crate::error::ServiceError;

#[derive(Debug, Clone)]
pub struct UserAccount {
    pub id: String,
    pub email: String,
    pub password_hash: String,
    pub roles: Vec<String>,
    pub permissions: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthTokens {
    pub access_token: String,
    pub token_type: &'static str,
    pub expires_in_secs: u64,
}

pub trait PasswordHasher: Send + Sync {
    fn hash_password(&self, plain: &str) -> Result<String, ServiceError>;
    fn verify_password(&self, plain: &str, hash: &str) -> Result<bool, ServiceError>;
}

pub trait TokenIssuer: Send + Sync {
    fn issue_access_token(&self, actor: &AuthActor) -> Result<AuthTokens, ServiceError>;
}

pub trait UserRepository: Send + Sync {
    fn find_by_email(&self, email: &str) -> Result<Option<UserAccount>, ServiceError>;
    fn insert(&self, user: UserAccount) -> Result<UserAccount, ServiceError>;
}
