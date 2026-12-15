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

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

impl TokenVerifier for StaticTokenVerifier {
    fn verify(&self, token: &str) -> Option<AuthActor> {
        if self.expected_token.is_empty()
            || !constant_time_eq(token.as_bytes(), self.expected_token.as_bytes())
        {
            return None;
        }
        Some(AuthActor {
            id: "local-admin".to_owned(),
            roles: vec!["admin".to_owned()],
            permissions: vec!["admin:read".to_owned(), "admin:write".to_owned()],
        })
    }
}
