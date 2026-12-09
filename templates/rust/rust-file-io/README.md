# rust-file-io

Lean Rust file, media & binary stream I/O template:

- `src/error.rs` — typed `FileIoError` enum
- `src/guards.rs` — magic-byte sniffing, max-byte limits, path safety checks
- `src/stream.rs` — bounded-memory `BufReader`/`BufWriter` streaming processor

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```
