package middleware

import (
	"net/http"

	"example.com/zealakit/stdlib-api/internal/presentation/http/respond"
)

// AppHandler wraps handlers that return an error, centralizing error-to-envelope translation.
type AppHandler func(http.ResponseWriter, *http.Request) error

func (h AppHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if err := h(w, r); err != nil {
		respond.WriteError(w, r, err)
	}
}
