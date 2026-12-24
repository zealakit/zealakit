use esp_core::core::{DeviceState, next_state};

fn main() {
    // Wire either `esp-hal` (`no_std`) or `esp-idf-svc` (`std` + `sdkconfig.defaults`) here
    // after selecting your ESP32 chip family and obtaining user approval for toolchain setup.
    let _state = next_state(DeviceState::Booting, false);
}
