# rust-cli-worker

Lean Rust CLI & local worker template:

- `src/cli.rs` — argument parsing & presentation
- `src/core.rs` — pure testable domain logic (zero terminal/network coupling)
- `src/adapters.rs` — external I/O adapters with explicit timeouts and cancellation

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```
