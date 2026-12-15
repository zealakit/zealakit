use std::collections::HashMap;
use std::sync::RwLock;
use std::time::{SystemTime, UNIX_EPOCH};

use argon2::password_hash::rand_core::OsRng;
use argon2::password_hash::{PasswordHash, PasswordHasher as _, PasswordVerifier as _, SaltString};
use argon2::Argon2;
use jsonwebtoken::{decode, encode, Algorithm, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};

use crate::domain::auth::{AuthTokens, PasswordHasher, TokenIssuer, UserAccount, UserRepository};
use crate::domain::{AuthActor, TokenVerifier};
use crate::error::ServiceError;

#[derive(Debug, Default, Clone)]
pub struct Argon2PasswordHasher;

impl PasswordHasher for Argon2PasswordHasher {
    fn hash_password(&self, plain: &str) -> Result<String, ServiceError> {
        let salt = SaltString::generate(&mut OsRng);
        Argon2::default()
            .hash_password(plain.as_bytes(), &salt)
            .map(|h| h.to_string())
            .map_err(|err| ServiceError::Internal(format!("password hash failed: {err}")))
    }

    fn verify_password(&self, plain: &str, hash: &str) -> Result<bool, ServiceError> {
        let parsed = PasswordHash::new(hash)
            .map_err(|err| ServiceError::Internal(format!("invalid password hash: {err}")))?;
        Ok(Argon2::default()
            .verify_password(plain.as_bytes(), &parsed)
            .is_ok())
    }
}

#[derive(Debug, Serialize, Deserialize)]
struct JwtClaims {
    sub: String,
    roles: Vec<String>,
    permissions: Vec<String>,
    iat: u64,
    exp: u64,
}

#[derive(Clone)]
pub struct JwtTokenService {
    secret: String,
    ttl_secs: u64,
}

impl JwtTokenService {
    pub fn from_env(is_development: bool) -> Result<Self, ServiceError> {
        let configured = std::env::var("JWT_SECRET")
            .ok()
            .map(|v| v.trim().to_owned())
            .filter(|v| !v.is_empty());
        let secret = match configured {
            Some(val) => {
                if !is_development
                    && (val == "dev-local-jwt-secret-change-me"
                        || val == "dev-only-jwt-secret-override-via-env"
                        || val.len() < 32)
                {
                    return Err(ServiceError::Internal(
                        "JWT_SECRET must be a strong secret (>= 32 bytes) outside development"
                            .to_owned(),
                    ));
                }
                val
            }
            None if is_development => "dev-only-jwt-secret-override-via-env".to_owned(),
            None => {
                return Err(ServiceError::Internal(
                    "JWT_SECRET must be set outside development".to_owned(),
                ))
            }
        };
        Ok(Self {
            secret,
            ttl_secs: 3_600,
        })
    }

    pub fn new(secret: impl Into<String>, ttl_secs: u64) -> Self {
        Self {
            secret: secret.into(),
            ttl_secs,
        }
    }
}

impl TokenIssuer for JwtTokenService {
    fn issue_access_token(&self, actor: &AuthActor) -> Result<AuthTokens, ServiceError> {
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0);
        let claims = JwtClaims {
            sub: actor.id.clone(),
            roles: actor.roles.clone(),
            permissions: actor.permissions.clone(),
            iat: now,
            exp: now.saturating_add(self.ttl_secs),
        };
        let token = encode(
            &Header::new(Algorithm::HS256),
            &claims,
            &EncodingKey::from_secret(self.secret.as_bytes()),
        )
        .map_err(|err| ServiceError::Internal(format!("jwt encode failed: {err}")))?;

        Ok(AuthTokens {
            access_token: token,
            token_type: "Bearer",
            expires_in_secs: self.ttl_secs,
        })
    }
}

impl TokenVerifier for JwtTokenService {
    fn verify(&self, token: &str) -> Option<AuthActor> {
        let validation = Validation::new(Algorithm::HS256);
        let data = decode::<JwtClaims>(
            token,
            &DecodingKey::from_secret(self.secret.as_bytes()),
            &validation,
        )
        .ok()?;
        Some(AuthActor {
            id: data.claims.sub,
            roles: data.claims.roles,
            permissions: data.claims.permissions,
        })
    }
}

#[derive(Debug, Default)]
pub struct MemoryUserRepository {
    users: RwLock<HashMap<String, UserAccount>>,
}

impl UserRepository for MemoryUserRepository {
    fn find_by_email(&self, email: &str) -> Result<Option<UserAccount>, ServiceError> {
        let guard = self
            .users
            .read()
            .map_err(|_| ServiceError::Internal("user store lock poisoned".to_owned()))?;
        Ok(guard.get(email).cloned())
    }

    fn insert(&self, user: UserAccount) -> Result<UserAccount, ServiceError> {
        let mut guard = self
            .users
            .write()
            .map_err(|_| ServiceError::Internal("user store lock poisoned".to_owned()))?;
        if guard.contains_key(&user.email) {
            return Err(ServiceError::Conflict("Email is already registered".to_owned()));
        }
        guard.insert(user.email.clone(), user.clone());
        Ok(user)
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use super::{Argon2PasswordHasher, JwtTokenService, MemoryUserRepository};
    use crate::application::auth_service::AuthService;
    use crate::domain::TokenVerifier;

    #[test]
    fn register_login_and_verify_jwt_roundtrip() {
        let jwt = Arc::new(JwtTokenService::new("test-jwt-secret", 3600));
        let service = AuthService::new(
            Arc::new(MemoryUserRepository::default()),
            Arc::new(Argon2PasswordHasher),
            jwt.clone(),
        );

        let reg = service
            .register("alice@example.com", "strong-password-1")
            .expect("register");
        let actor = jwt.verify(&reg.access_token).expect("verify jwt");
        assert!(actor.has_any_role(&["user"]));
        assert!(actor.has_permission("profile:read"));

        let logged_in = service
            .login("alice@example.com", "strong-password-1")
            .expect("login");
        assert!(jwt.verify(&logged_in.access_token).is_some());
        assert!(service.login("alice@example.com", "wrong-password").is_err());
    }
}
