pub mod error;
pub mod guards;
pub mod stream;

#[cfg(test)]
mod tests {
    use std::io::Cursor;

    use crate::error::FileIoError;
    use crate::guards::{sniff_magic_bytes, validate_relative_path, DetectedFormat};
    use crate::stream::copy_bounded;

    #[test]
    fn sniffs_supported_headers_and_rejects_bad_paths() {
        assert_eq!(sniff_magic_bytes(b"\x89PNG\r\n").unwrap(), DetectedFormat::Png);
        assert_eq!(sniff_magic_bytes(b"%PDF-1.7").unwrap(), DetectedFormat::Pdf);
        assert!(matches!(sniff_magic_bytes(b"NOPE"), Err(FileIoError::InvalidMagicBytes)));
        assert!(validate_relative_path("../secret").is_err());
        assert!(validate_relative_path("uploads/file.png").is_ok());
    }

    #[test]
    fn copies_bounded_stream_and_enforces_limit() {
        let mut out = Vec::new();
        let written = copy_bounded(Cursor::new(b"hello"), &mut out, 16).unwrap();
        assert_eq!(written, 5);
        assert_eq!(out, b"hello");

        let mut overflow = Vec::new();
        let err = copy_bounded(Cursor::new(b"0123456789"), &mut overflow, 4).unwrap_err();
        assert!(matches!(err, FileIoError::LimitExceeded { .. }));
    }
}
