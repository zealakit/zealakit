use crate::domain::{AuthActor, TokenVerifier};

#[derive(Clone)]
pub struct StaticTokenVerifier {
    expected_token: String,
}

impl StaticTokenVerifier {
    pub fn new(expected_token: impl Into<String>) -> Self {
        Self {
            expected_token: expected_token.into(),
        }
    }
}

impl TokenVerifier for StaticTokenVerifier {
    fn verify(&self, token: &str) -> Option<AuthActor> {
        if self.expected_token.is_empty() || token != self.expected_token {
            return None;
        }
        Some(AuthActor {
            id: "local-admin".to_owned(),
            roles: vec!["admin".to_owned()],
            permissions: vec!["admin:read".to_owned(), "admin:write".to_owned()],
        })
    }
}
