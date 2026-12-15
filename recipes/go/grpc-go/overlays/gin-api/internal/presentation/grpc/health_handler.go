package grpcserver

import (
	"context"

	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/presentation/grpc/gen/healthv1"
)

// HealthHandler adapts gRPC health checks to application logic.
type HealthHandler struct{}

func (h *HealthHandler) Check(_ context.Context, _ *healthv1.HealthCheckRequest) (*healthv1.HealthCheckResponse, error) {
	return &healthv1.HealthCheckResponse{Status: "SERVING"}, nil
}
