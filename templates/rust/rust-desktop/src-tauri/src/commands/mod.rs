use crate::adapters::SystemPreferencesAdapter;
use crate::core::{greeting_for_workspace, DesktopError};

/// Thin IPC command entrypoint delegating directly to `core`.
pub fn greet_workspace_command(workspace_name: &str) -> Result<String, DesktopError> {
    let adapter = SystemPreferencesAdapter;
    greeting_for_workspace(&adapter, workspace_name)
}
