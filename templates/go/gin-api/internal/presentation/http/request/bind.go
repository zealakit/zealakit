package request

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/gin-gonic/gin/binding"
	"github.com/go-playground/validator/v10"

	"example.com/zealakit/gin-api/internal/presentation/http/response"
)

// DefaultMaxBodyBytes limits JSON request payloads to 1 MiB to prevent memory DoS.
const DefaultMaxBodyBytes int64 = 1 << 20

// FieldError describes a single validation failure for a request field.
type FieldError struct {
	Field   string `json:"field"`
	Message string `json:"message"`
}

var idPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,128}$`)

// BindStrictJSON decodes a single JSON object with a 1 MiB body limit,
// DisallowUnknownFields, trailing-token rejection, and struct validation.
func BindStrictJSON[T any](c *gin.Context) (T, bool) {
	return BindStrictJSONWithLimit[T](c, DefaultMaxBodyBytes)
}

// BindStrictJSONWithLimit decodes JSON with a caller-specified byte limit.
func BindStrictJSONWithLimit[T any](c *gin.Context, maxBytes int64) (T, bool) {
	var target T
	if c.Request.Body == nil {
		response.BadRequest(c, "INVALID_JSON", "request body is required", nil)
		return target, false
	}

	limited := http.MaxBytesReader(c.Writer, c.Request.Body, maxBytes)
	decoder := json.NewDecoder(limited)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(&target); err != nil {
		var maxBytesErr *http.MaxBytesError
		if errors.As(err, &maxBytesErr) {
			response.Error(
				c,
				http.StatusRequestEntityTooLarge,
				"PAYLOAD_TOO_LARGE",
				fmt.Sprintf("request body exceeds %d bytes limit", maxBytes),
				nil,
			)
			return target, false
		}
		if errors.Is(err, io.EOF) {
			response.BadRequest(c, "INVALID_JSON", "request body is required", nil)
			return target, false
		}
		response.BadRequest(c, "INVALID_JSON", "invalid JSON payload", []FieldError{
			{Field: "body", Message: sanitizeJSONError(err)},
		})
		return target, false
	}

	// Reject trailing garbage after the first JSON value (e.g. `{"a":1}{"b":2}`).
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		response.BadRequest(c, "INVALID_JSON", "request body must contain a single JSON object", nil)
		return target, false
	}

	if binding.Validator != nil {
		if err := binding.Validator.ValidateStruct(&target); err != nil {
			response.BadRequest(c, "VALIDATION_ERROR", "validation failed", translateValidationErrors(err))
			return target, false
		}
	}

	return target, true
}

// ParseIDParam validates and trims a path identifier parameter.
func ParseIDParam(c *gin.Context, paramName string) (string, bool) {
	value := strings.TrimSpace(c.Param(paramName))
	if value == "" || !idPattern.MatchString(value) {
		response.BadRequest(
			c,
			"INVALID_ID",
			fmt.Sprintf("invalid '%s' parameter", paramName),
			[]FieldError{{Field: paramName, Message: "must be a valid identifier"}},
		)
		return "", false
	}
	return value, true
}

func sanitizeJSONError(err error) string {
	var syntaxErr *json.SyntaxError
	if errors.As(err, &syntaxErr) {
		return fmt.Sprintf("malformed JSON at byte offset %d", syntaxErr.Offset)
	}
	var typeErr *json.UnmarshalTypeError
	if errors.As(err, &typeErr) && typeErr.Field != "" {
		return fmt.Sprintf("invalid type for field '%s'", typeErr.Field)
	}
	if strings.HasPrefix(err.Error(), "json: unknown field ") {
		return strings.TrimPrefix(err.Error(), "json: ")
	}
	return "invalid JSON syntax or field value"
}

func translateValidationErrors(err error) []FieldError {
	var validationErrs validator.ValidationErrors
	if !errors.As(err, &validationErrs) {
		return []FieldError{{Field: "body", Message: "validation failed"}}
	}

	issues := make([]FieldError, 0, len(validationErrs))
	for _, fieldErr := range validationErrs {
		issues = append(issues, FieldError{
			Field:   strings.ToLower(fieldErr.Field()),
			Message: fmt.Sprintf("failed '%s' validation", fieldErr.Tag()),
		})
	}
	return issues
}
