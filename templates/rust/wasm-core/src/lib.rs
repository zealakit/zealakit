pub mod bindings;
pub mod core;

#[cfg(test)]
mod tests {
    use crate::bindings::wasm_normalize_slug;
    use crate::core::{normalize_slug, TransformError};

    #[test]
    fn normalizes_slug_and_delegates_through_bindings() {
        assert_eq!(normalize_slug("  Hello Rust Wasm ").unwrap(), "hello-rust-wasm");
        assert_eq!(normalize_slug("   ").unwrap_err(), TransformError::EmptyInput);
        assert_eq!(wasm_normalize_slug("Fast Core"), "fast-core");
    }
}
