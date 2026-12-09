pub mod adapters;
pub mod commands;
pub mod core;

#[cfg(test)]
mod tests {
    use crate::commands::greet_workspace_command;
    use crate::core::DesktopError;

    #[test]
    fn desktop_core_runs_without_webview() {
        assert_eq!(
            greet_workspace_command("Zealakit").unwrap(),
            "Zealakit: desktop runtime ready"
        );
        assert!(matches!(
            greet_workspace_command("  "),
            Err(DesktopError::InvalidInput(_))
        ));
    }
}
