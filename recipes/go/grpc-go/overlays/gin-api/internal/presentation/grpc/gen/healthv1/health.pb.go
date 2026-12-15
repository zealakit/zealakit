// Code scaffolded by zealakit for offline builds. Regenerate with: protoc --go_out=. --go-grpc_out=. proto/health.proto
package healthv1

type HealthCheckRequest struct {
	Service string `json:"service,omitempty"`
}

type HealthCheckResponse struct {
	Status string `json:"status,omitempty"`
}
