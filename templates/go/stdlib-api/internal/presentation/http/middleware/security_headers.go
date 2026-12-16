package middleware

import "net/http"

type securityHeaderWriter struct {
	http.ResponseWriter
}

func (w *securityHeaderWriter) WriteHeader(statusCode int) {
	h := w.Header()
	h.Del("X-Powered-By")
	h.Del("Server")
	w.ResponseWriter.WriteHeader(statusCode)
}

func (w *securityHeaderWriter) Unwrap() http.ResponseWriter {
	return w.ResponseWriter
}

// SecurityHeaders sets defensive HTTP response headers and strips technology fingerprints.
func SecurityHeaders(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		next.ServeHTTP(&securityHeaderWriter{ResponseWriter: w}, r)
	})
}
