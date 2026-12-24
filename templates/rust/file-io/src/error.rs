use std::fmt;
use std::io;

#[derive(Debug)]
pub enum FileIoError {
    InvalidMagicBytes,
    LimitExceeded { max_bytes: usize, actual_bytes: usize },
    InvalidPath(String),
    Io(io::Error),
}

impl fmt::Display for FileIoError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidMagicBytes => write!(f, "unrecognized file header magic bytes"),
            Self::LimitExceeded { max_bytes, actual_bytes } => {
                write!(f, "stream exceeded limit ({actual_bytes} > {max_bytes} bytes)")
            }
            Self::InvalidPath(msg) => write!(f, "invalid path: {msg}"),
            Self::Io(err) => write!(f, "i/o error: {err}"),
        }
    }
}

impl std::error::Error for FileIoError {}

impl From<io::Error> for FileIoError {
    fn from(value: io::Error) -> Self {
        Self::Io(value)
    }
}
