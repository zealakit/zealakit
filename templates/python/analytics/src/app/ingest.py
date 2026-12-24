import csv
from pathlib import Path


def read_csv_records(path: Path) -> list[dict[str, str]]:
    """Read raw string rows from a CSV file."""
    with path.open("r", encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))
