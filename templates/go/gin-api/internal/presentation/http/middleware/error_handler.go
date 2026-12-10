package middleware

import (
	"errors"
	"log/slog"
	"net/http"

	"github.com/gin-gonic/gin"

	"example.com/zealakit/gin-api/internal/presentation/http/response"
)

// AppError represents a structured HTTP/domain error mapped by ErrorHandler.
type AppError struct {
	StatusCode int
	Code       string
	Message    string
	Details    any
}

func (e *AppError) Error() string {
	return e.Message
}

// NewAppError constructs a typed AppError.
func NewAppError(statusCode int, code string, message string, details any) *AppError {
	return &AppError{
		StatusCode: statusCode,
		Code:       code,
		Message:    message,
		Details:    details,
	}
}

// ErrorHandler maps errors attached via c.Error(err) into the unified ErrorEnvelope.
func ErrorHandler(logger *slog.Logger) gin.HandlerFunc {
	return func(c *gin.Context) {
		c.Next()

		if len(c.Errors) == 0 || c.Writer.Written() {
			return
		}

		last := c.Errors.Last().Err
		var appErr *AppError
		if errors.As(last, &appErr) {
			status := appErr.StatusCode
			if status == 0 {
				status = http.StatusBadRequest
			}
			response.Error(c, status, appErr.Code, appErr.Message, appErr.Details)
			return
		}

		logger.Error("unhandled request error",
			"error", last,
			"method", c.Request.Method,
			"path", c.Request.URL.Path,
			"request_id", RequestIDFromContext(c),
		)
		response.Internal(c)
	}
}
