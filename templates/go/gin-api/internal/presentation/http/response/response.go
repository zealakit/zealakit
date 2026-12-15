package response

import (
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// SuccessEnvelope is the standard success payload wrapper for API endpoints.
type SuccessEnvelope struct {
	Success bool `json:"success"`
	Data    any  `json:"data"`
	Meta    any  `json:"meta,omitempty"`
}

// ErrorEnvelope is the unified error payload shape for this API.
type ErrorEnvelope struct {
	Success    bool   `json:"success"`
	StatusCode int    `json:"statusCode"`
	Code       string `json:"code"`
	Message    string `json:"message"`
	Details    any    `json:"details"`
	Timestamp  string `json:"timestamp"`
	Path       string `json:"path"`
}

// JSON writes a raw JSON payload with the given status (e.g. health probes).
func JSON(c *gin.Context, status int, payload any) {
	c.JSON(status, payload)
}

// OK writes a standard { success: true, data } JSON response.
func OK(c *gin.Context, status int, data any) {
	c.JSON(status, SuccessEnvelope{
		Success: true,
		Data:    data,
	})
}

// Paginated writes a standard { success: true, data, meta } JSON response.
func Paginated(c *gin.Context, status int, data any, meta any) {
	c.JSON(status, SuccessEnvelope{
		Success: true,
		Data:    data,
		Meta:    meta,
	})
}

// Error writes a unified error envelope. Internal details stay in logs, not here.
func Error(c *gin.Context, status int, code string, message string, details any) {
	c.AbortWithStatusJSON(status, ErrorEnvelope{
		Success:    false,
		StatusCode: status,
		Code:       code,
		Message:    message,
		Details:    details,
		Timestamp:  time.Now().UTC().Format(time.RFC3339),
		Path:       c.Request.URL.Path,
	})
}

// BadRequest writes a 400 error envelope.
func BadRequest(c *gin.Context, code string, message string, details any) {
	Error(c, http.StatusBadRequest, code, message, details)
}

// Unauthorized writes a 401 error envelope.
func Unauthorized(c *gin.Context, message string) {
	Error(c, http.StatusUnauthorized, "UNAUTHORIZED", message, nil)
}

// Forbidden writes a 403 error envelope.
func Forbidden(c *gin.Context, message string) {
	Error(c, http.StatusForbidden, "FORBIDDEN", message, nil)
}

// NotFound writes a 404 error envelope.
func NotFound(c *gin.Context, message string) {
	Error(c, http.StatusNotFound, "NOT_FOUND", message, nil)
}

// Internal writes a generic 500 error envelope without leaking internal details.
func Internal(c *gin.Context) {
	Error(c, http.StatusInternalServerError, "INTERNAL_SERVER_ERROR", "internal server error", nil)
}
