use std::fmt;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DesktopError {
    InvalidInput(String),
    Storage(String),
}

impl fmt::Display for DesktopError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidInput(msg) => write!(f, "invalid input: {msg}"),
            Self::Storage(msg) => write!(f, "storage error: {msg}"),
        }
    }
}

pub trait PreferencesPort {
    fn app_summary(&self) -> Result<String, DesktopError>;
}

pub fn greeting_for_workspace<P: PreferencesPort>(
    port: &P,
    workspace_name: &str,
) -> Result<String, DesktopError> {
    let trimmed = workspace_name.trim();
    if trimmed.is_empty() {
        return Err(DesktopError::InvalidInput("workspace name cannot be empty".to_owned()));
    }
    let summary = port.app_summary()?;
    Ok(format!("{trimmed}: {summary}"))
}
