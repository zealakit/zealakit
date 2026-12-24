import json
from pathlib import Path


def write_json_report(path: Path, payload: dict[str, object]) -> None:
    """Write analytics output JSON cleanly."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
