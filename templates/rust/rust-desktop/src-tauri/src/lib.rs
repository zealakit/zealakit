pub mod adapters;
pub mod commands;
pub mod core;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![commands::greet_workspace_command])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use crate::commands::greet_workspace;
    use crate::core::DesktopError;

    #[test]
    fn desktop_core_runs_without_webview() {
        assert_eq!(
            greet_workspace("Zealakit").unwrap(),
            "Zealakit: desktop runtime ready"
        );
        assert!(matches!(
            greet_workspace("  "),
            Err(DesktopError::InvalidInput(_))
        ));
    }
}
