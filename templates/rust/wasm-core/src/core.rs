#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TransformError {
    EmptyInput,
}

pub fn normalize_slug(input: &str) -> Result<String, TransformError> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Err(TransformError::EmptyInput);
    }
    Ok(trimmed
        .to_lowercase()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join("-"))
}
