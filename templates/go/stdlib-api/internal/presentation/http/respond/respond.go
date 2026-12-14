package respond

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"
)

// SuccessEnvelope wraps standard JSON success payloads.
type SuccessEnvelope struct {
	Success bool `json:"success"`
	Data    any  `json:"data"`
	Meta    any  `json:"meta,omitempty"`
}

// ErrorEnvelope wraps normalized JSON error payloads.
type ErrorEnvelope struct {
	Success    bool   `json:"success"`
	StatusCode int    `json:"statusCode"`
	Code       string `json:"code"`
	Message    string `json:"message"`
	Details    any    `json:"details"`
	Timestamp  string `json:"timestamp"`
	Path       string `json:"path"`
}

// FieldValidationIssue describes a single invalid input field.
type FieldValidationIssue struct {
	Field       string   `json:"field"`
	Constraints []string `json:"constraints"`
}

// AppError represents a structured HTTP/domain error mapped at the transport edge.
type AppError struct {
	StatusCode int
	Code       string
	Message    string
	Details    any
}

func (e *AppError) Error() string {
	return e.Message
}

// NewAppError constructs a structured AppError.
func NewAppError(status int, code, message string, details any) *AppError {
	return &AppError{
		StatusCode: status,
		Code:       code,
		Message:    message,
		Details:    details,
	}
}

// JSON writes a JSON response with the given status code.
func JSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if payload == nil {
		return
	}
	if err := json.NewEncoder(w).Encode(payload); err != nil {
		slog.Error("failed to encode JSON response", "error", err)
	}
}

// OK writes a 200 unified success envelope.
func OK(w http.ResponseWriter, data any) {
	JSON(w, http.StatusOK, SuccessEnvelope{Success: true, Data: data})
}

// Created writes a 201 unified success envelope.
func Created(w http.ResponseWriter, data any) {
	JSON(w, http.StatusCreated, SuccessEnvelope{Success: true, Data: data})
}

// Paginated writes a 200 unified success envelope with pagination metadata.
func Paginated(w http.ResponseWriter, data, meta any) {
	JSON(w, http.StatusOK, SuccessEnvelope{Success: true, Data: data, Meta: meta})
}

// RawText writes a plain-text response when a route opts out of the JSON envelope.
func RawText(w http.ResponseWriter, status int, body string) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.WriteHeader(status)
	_, _ = w.Write([]byte(body))
}

// WriteError normalizes AppError and unexpected errors into ErrorEnvelope without leaking internals in production.
func WriteError(w http.ResponseWriter, r *http.Request, err error) {
	path := ""
	if r != nil && r.URL != nil {
		path = r.URL.Path
	}

	var appErr *AppError
	if errors.As(err, &appErr) {
		JSON(w, appErr.StatusCode, ErrorEnvelope{
			Success:    false,
			StatusCode: appErr.StatusCode,
			Code:       appErr.Code,
			Message:    appErr.Message,
			Details:    appErr.Details,
			Timestamp:  time.Now().UTC().Format(time.RFC3339),
			Path:       path,
		})
		return
	}

	var details any
	if strings.EqualFold(os.Getenv("APP_ENV"), "development") && err != nil {
		details = err.Error()
	}
	slog.Error("unhandled http error", "path", path, "error", err)
	JSON(w, http.StatusInternalServerError, ErrorEnvelope{
		Success:    false,
		StatusCode: http.StatusInternalServerError,
		Code:       "INTERNAL_SERVER_ERROR",
		Message:    "Internal server error",
		Details:    details,
		Timestamp:  time.Now().UTC().Format(time.RFC3339),
		Path:       path,
	})
}

// ErrorBody is the legacy simple error payload shape kept for backwards compatibility.
type ErrorBody struct {
	Error string `json:"error"`
}

// ErrorJSON writes a simple JSON error response.
func ErrorJSON(w http.ResponseWriter, status int, message string) {
	JSON(w, status, ErrorBody{Error: message})
}
