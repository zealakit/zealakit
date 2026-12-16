package middleware

import "github.com/gin-gonic/gin"

type securityHeaderWriter struct {
	gin.ResponseWriter
}

func (w *securityHeaderWriter) WriteHeader(statusCode int) {
	h := w.Header()
	h.Del("X-Powered-By")
	h.Del("Server")
	w.ResponseWriter.WriteHeader(statusCode)
}

func (w *securityHeaderWriter) WriteHeaderNow() {
	h := w.Header()
	h.Del("X-Powered-By")
	h.Del("Server")
	w.ResponseWriter.WriteHeaderNow()
}

// SecurityHeaders sets defensive HTTP response headers and strips technology fingerprints.
func SecurityHeaders() gin.HandlerFunc {
	return func(c *gin.Context) {
		h := c.Writer.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		c.Writer = &securityHeaderWriter{ResponseWriter: c.Writer}
		c.Next()
	}
}
