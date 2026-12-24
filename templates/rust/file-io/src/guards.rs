use crate::error::FileIoError;

pub const DEFAULT_MAX_BYTES: usize = 16 * 1024 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DetectedFormat {
    Png,
    Pdf,
}

pub fn sniff_magic_bytes(header: &[u8]) -> Result<DetectedFormat, FileIoError> {
    if header.starts_with(&[0x89, b'P', b'N', b'G']) {
        return Ok(DetectedFormat::Png);
    }
    if header.starts_with(b"%PDF") {
        return Ok(DetectedFormat::Pdf);
    }
    Err(FileIoError::InvalidMagicBytes)
}

pub fn validate_relative_path(path: &str) -> Result<(), FileIoError> {
    if path.is_empty() || path.contains("..") || path.starts_with('/') || path.starts_with('\\') {
        return Err(FileIoError::InvalidPath(path.to_owned()));
    }
    Ok(())
}
