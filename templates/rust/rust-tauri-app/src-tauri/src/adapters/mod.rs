use crate::core::{DesktopError, PreferencesPort};

pub struct SystemPreferencesAdapter;

impl PreferencesPort for SystemPreferencesAdapter {
    fn app_summary(&self) -> Result<String, DesktopError> {
        Ok("desktop runtime ready".to_owned())
    }
}
