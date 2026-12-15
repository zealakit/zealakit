use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, OnceLock};

use crate::domain::auth::{AuthTokens, PasswordHasher, TokenIssuer, UserAccount, UserRepository};
use crate::domain::AuthActor;
use crate::error::{FieldValidationIssue, ServiceError};

static USER_SEQ: AtomicU64 = AtomicU64::new(1);
static DUMMY_HASH_CACHE: OnceLock<String> = OnceLock::new();

#[derive(Clone)]
pub struct AuthService {
    users: Arc<dyn UserRepository>,
    hasher: Arc<dyn PasswordHasher>,
    issuer: Arc<dyn TokenIssuer>,
}

impl AuthService {
    pub fn new(
        users: Arc<dyn UserRepository>,
        hasher: Arc<dyn PasswordHasher>,
        issuer: Arc<dyn TokenIssuer>,
    ) -> Self {
        Self {
            users,
            hasher,
            issuer,
        }
    }

    pub fn register(&self, email: &str, password: &str) -> Result<AuthTokens, ServiceError> {
        let normalized_email = email.trim().to_ascii_lowercase();
        validate_credentials(&normalized_email, password)?;

        if self.users.find_by_email(&normalized_email)?.is_some() {
            return Err(ServiceError::Conflict("Email is already registered".to_owned()));
        }

        let password_hash = self.hasher.hash_password(password)?;
        let id = format!("user-{}", USER_SEQ.fetch_add(1, Ordering::Relaxed));
        let user = UserAccount {
            id: id.clone(),
            email: normalized_email,
            password_hash,
            roles: vec!["user".to_owned()],
            permissions: vec!["profile:read".to_owned()],
        };
        let saved = self.users.insert(user)?;

        self.issuer.issue_access_token(&AuthActor {
            id: saved.id,
            roles: saved.roles,
            permissions: saved.permissions,
        })
    }

    pub fn login(&self, email: &str, password: &str) -> Result<AuthTokens, ServiceError> {
        let normalized_email = email.trim().to_ascii_lowercase();
        validate_credentials(&normalized_email, password)?;

        let Some(user) = self.users.find_by_email(&normalized_email)? else {
            let dummy_hash = DUMMY_HASH_CACHE.get_or_init(|| {
                self.hasher
                    .hash_password("dummy-timing-equalization-placeholder")
                    .unwrap_or_default()
            });
            if !dummy_hash.is_empty() {
                let _ = self.hasher.verify_password(password, dummy_hash);
            }
            return Err(ServiceError::Unauthorized("Invalid email or password".to_owned()));
        };

        if !self.hasher.verify_password(password, &user.password_hash)? {
            return Err(ServiceError::Unauthorized("Invalid email or password".to_owned()));
        }

        self.issuer.issue_access_token(&AuthActor {
            id: user.id,
            roles: user.roles,
            permissions: user.permissions,
        })
    }
}

fn validate_credentials(email: &str, password: &str) -> Result<(), ServiceError> {
    let mut issues = Vec::new();
    if !email.contains('@') || email.len() < 5 {
        issues.push(FieldValidationIssue {
            field: "email".to_owned(),
            constraints: vec!["email must be a valid email address".to_owned()],
        });
    }
    if password.len() < 8 {
        issues.push(FieldValidationIssue {
            field: "password".to_owned(),
            constraints: vec!["password must be at least 8 characters".to_owned()],
        });
    }
    if !issues.is_empty() {
        return Err(ServiceError::Validation {
            message: "Validation failed".to_owned(),
            details: issues,
        });
    }
    Ok(())
}
