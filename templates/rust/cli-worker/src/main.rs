mod adapters;
mod cli;
mod core;

use adapters::LocalConfigAdapter;
use cli::run_cli;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let adapter = LocalConfigAdapter;
    match run_cli(&args, &adapter) {
        Ok(output) => println!("{output}"),
        Err(err) => {
            eprintln!("error: {err}");
            std::process::exit(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use crate::adapters::LocalConfigAdapter;
    use crate::core::{execute_job, TaskStatus};

    #[test]
    fn core_handles_cancellation_and_runs_with_adapter() {
        let adapter = LocalConfigAdapter;
        assert_eq!(
            execute_job(&adapter, "demo", true, Duration::from_secs(1)).unwrap(),
            TaskStatus::Cancelled
        );
        assert_eq!(
            execute_job(&adapter, "demo", false, Duration::from_secs(1)).unwrap(),
            TaskStatus::Completed("processed target=demo".to_owned())
        );
    }
}
