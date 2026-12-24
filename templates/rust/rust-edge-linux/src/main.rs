use edge_core::adapters::StdoutSink;
use edge_core::core::{TelemetrySample, forward_sample};

fn main() {
    let sink = StdoutSink;
    let sample = TelemetrySample {
        sensor_id: "edge-boot".to_string(),
        value_milli: 1_000,
    };
    if let Err(err) = forward_sample(&sample, &sink) {
        eprintln!("edge forward error: {err:?}");
        std::process::exit(1);
    }
}
