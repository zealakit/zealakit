use crate::adapters::SystemPreferencesAdapter;
use crate::core::{greeting_for_workspace, DesktopError};

/// Pure Rust command helper testable without a WebView.
pub fn greet_workspace(workspace_name: &str) -> Result<String, DesktopError> {
    let adapter = SystemPreferencesAdapter;
    greeting_for_workspace(&adapter, workspace_name)
}

/// Thin Tauri IPC command entrypoint delegating directly to `core`.
#[tauri::command]
pub fn greet_workspace_command(workspace_name: String) -> Result<String, String> {
    greet_workspace(&workspace_name).map_err(|err| err.to_string())
}
