use std::io::{BufReader, BufWriter, Read, Write};

use crate::error::FileIoError;

const CHUNK_SIZE: usize = 8 * 1024;

pub fn copy_bounded<R: Read, W: Write>(
    reader: R,
    writer: W,
    max_bytes: usize,
) -> Result<usize, FileIoError> {
    let mut buf_reader = BufReader::new(reader);
    let mut buf_writer = BufWriter::new(writer);
    let mut chunk = [0_u8; CHUNK_SIZE];
    let mut total = 0_usize;

    loop {
        let read_bytes = buf_reader.read(&mut chunk)?;
        if read_bytes == 0 {
            break;
        }
        total += read_bytes;
        if total > max_bytes {
            return Err(FileIoError::LimitExceeded {
                max_bytes,
                actual_bytes: total,
            });
        }
        buf_writer.write_all(&chunk[..read_bytes])?;
    }
    buf_writer.flush()?;
    Ok(total)
}
