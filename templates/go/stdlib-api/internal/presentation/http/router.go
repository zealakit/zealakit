package httpapi

import (
	"net/http"

	"example.com/zealakit/stdlib-api/internal/presentation/http/handler"
)

// NewRouter registers HTTP routes on a ServeMux.
func NewRouter() *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", handler.Health)
	mux.HandleFunc("GET /api/v1/hello", handler.Hello)
	return mux
}
