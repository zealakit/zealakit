//! Lightweight platform/transport adapters implementing `core` trait ports.

use crate::core::{EdgeError, TelemetrySample, TelemetrySink};

/// Safe default stdout adapter for local development (swap for MQTT/HTTP/gRPC after opt-in).
pub struct StdoutSink;

impl TelemetrySink for StdoutSink {
    fn publish(&self, sample: &TelemetrySample) -> Result<(), EdgeError> {
        println!("{}: {}", sample.sensor_id, sample.value_milli);
        Ok(())
    }
}
