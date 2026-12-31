//! Pure ESP32 domain logic shared across both `no_std` (`esp-hal`) and `std` (`esp-idf`) modes.
//! Host-testable via `cargo test --lib`.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DeviceState {
    Booting,
    Connected,
    Offline,
}

/// Transition device connectivity state without any HAL or ESP-IDF dependency.
pub fn next_state(current: DeviceState, wifi_ready: bool) -> DeviceState {
    match (current, wifi_ready) {
        (_, true) => DeviceState::Connected,
        (DeviceState::Booting | DeviceState::Connected, false) => DeviceState::Offline,
        (DeviceState::Offline, false) => DeviceState::Offline,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn transitions_wifi_state() {
        assert_eq!(next_state(DeviceState::Booting, true), DeviceState::Connected);
        assert_eq!(next_state(DeviceState::Connected, false), DeviceState::Offline);
        assert_eq!(next_state(DeviceState::Offline, false), DeviceState::Offline);
    }
}
