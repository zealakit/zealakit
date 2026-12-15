#!/usr/bin/env sh
set -eu
python -m grpc_tools.protoc -I proto --python_out=src/app/presentation/grpc/gen --grpc_python_out=src/app/presentation/grpc/gen proto/health.proto
