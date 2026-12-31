#![no_std]
#![no_main]

use core::panic::PanicInfo;

use embedded_core::core::adc_to_millivolts;

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {
        core::hint::spin_loop();
    }
}

/// Minimal bare-metal entry skeleton.
/// Wire `#[cortex_m_rt::entry]` or `#[riscv_rt::entry]` and your HAL init here
/// after choosing a concrete MCU crate and verifying `memory.x` / `Embed.toml`.
#[unsafe(no_mangle)]
pub extern "C" fn _start() -> ! {
    let _sample_mv = adc_to_millivolts(2048, 3300);
    loop {
        core::hint::spin_loop();
    }
}
