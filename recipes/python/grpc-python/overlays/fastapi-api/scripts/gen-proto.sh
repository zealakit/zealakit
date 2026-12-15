#!/usr/bin/env sh
set -eu
python -m grpc_tools.protoc -I proto --python_out=src/app/presentation/grpc/gen --grpc_python_out=src/app/presentation/grpc/gen proto/health.proto
python -c '
from pathlib import Path
p = Path("src/app/presentation/grpc/gen/health_pb2_grpc.py")
text = p.read_text(encoding="utf-8").replace(
    "import health_pb2 as health__pb2",
    "from . import health_pb2 as health__pb2",
)
p.write_text(text, encoding="utf-8")
'
