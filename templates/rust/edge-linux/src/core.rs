//! Pure `std` edge domain logic & lightweight trait ports (zero hardware/network SDK imports).

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TelemetrySample {
    pub sensor_id: String,
    pub value_milli: i64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum EdgeError {
    EmptySensorId,
    Transport(String),
}

pub trait TelemetrySink {
    fn publish(&self, sample: &TelemetrySample) -> Result<(), EdgeError>;
}

/// Validate and forward one telemetry sample through the injected sink port.
pub fn forward_sample<S: TelemetrySink>(
    sample: &TelemetrySample,
    sink: &S,
) -> Result<(), EdgeError> {
    if sample.sensor_id.trim().is_empty() {
        return Err(EdgeError::EmptySensorId);
    }
    sink.publish(sample)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    struct FakeSink(RefCell<Vec<TelemetrySample>>);

    impl TelemetrySink for FakeSink {
        fn publish(&self, sample: &TelemetrySample) -> Result<(), EdgeError> {
            self.0.borrow_mut().push(sample.clone());
            Ok(())
        }
    }

    #[test]
    fn forwards_valid_sample() {
        let sink = FakeSink(RefCell::new(Vec::new()));
        let sample = TelemetrySample {
            sensor_id: "temp-01".to_string(),
            value_milli: 23_500,
        };
        assert_eq!(forward_sample(&sample, &sink), Ok(()));
        assert_eq!(sink.0.borrow().len(), 1);
    }

    #[test]
    fn rejects_empty_sensor_id() {
        let sink = FakeSink(RefCell::new(Vec::new()));
        let sample = TelemetrySample {
            sensor_id: "   ".to_string(),
            value_milli: 0,
        };
        assert_eq!(forward_sample(&sample, &sink), Err(EdgeError::EmptySensorId));
        assert!(sink.0.borrow().is_empty());
    }
}
