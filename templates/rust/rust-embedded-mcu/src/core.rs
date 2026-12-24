//! Pure `no_std` domain/core logic decoupled from HAL, PAC, and interrupt code.
//! Runs directly on the host via `cargo test --lib`.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ReadingError {
    OutOfRange,
}

/// Convert raw 12-bit ADC sample (`0..=4095`) into millivolts for a given reference voltage.
pub fn adc_to_millivolts(raw: u16, vref_mv: u32) -> Result<u32, ReadingError> {
    if raw > 4095 {
        return Err(ReadingError::OutOfRange);
    }
    Ok(((raw as u32) * vref_mv) / 4095)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_valid_adc_samples() {
        assert_eq!(adc_to_millivolts(0, 3300), Ok(0));
        assert_eq!(adc_to_millivolts(4095, 3300), Ok(3300));
    }

    #[test]
    fn rejects_out_of_range_samples() {
        assert_eq!(adc_to_millivolts(4096, 3300), Err(ReadingError::OutOfRange));
    }
}
