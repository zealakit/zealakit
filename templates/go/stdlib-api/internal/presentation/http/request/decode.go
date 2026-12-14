package request

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"regexp"
	"strings"

	"example.com/zealakit/stdlib-api/internal/presentation/http/respond"
)

var safeIDPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,64}$`)

// Validator is implemented by request DTOs that perform domain-edge field validation.
type Validator interface {
	Validate() []respond.FieldValidationIssue
}

// DecodeStrictJSON decodes a JSON request body rejecting unknown fields and trailing data.
func DecodeStrictJSON(r *http.Request, dst any) error {
	if r.Body == nil {
		return respond.NewAppError(
			http.StatusBadRequest,
			"VALIDATION_ERROR",
			"Validation failed",
			[]respond.FieldValidationIssue{{Field: "body", Constraints: []string{"request body is required"}}},
		)
	}

	dec := json.NewDecoder(io.LimitReader(r.Body, 1<<20))
	dec.DisallowUnknownFields()

	if err := dec.Decode(dst); err != nil {
		return respond.NewAppError(
			http.StatusBadRequest,
			"VALIDATION_ERROR",
			"Validation failed",
			[]respond.FieldValidationIssue{extractDecodeIssue(err)},
		)
	}

	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return respond.NewAppError(
			http.StatusBadRequest,
			"VALIDATION_ERROR",
			"Validation failed",
			[]respond.FieldValidationIssue{{Field: "body", Constraints: []string{"body must contain a single JSON object"}}},
		)
	}

	if v, ok := dst.(Validator); ok {
		if issues := v.Validate(); len(issues) > 0 {
			return respond.NewAppError(http.StatusBadRequest, "VALIDATION_ERROR", "Validation failed", issues)
		}
	}

	return nil
}

// ParseIDParam validates and trims a resource identifier path/query parameter.
func ParseIDParam(raw, field string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if !safeIDPattern.MatchString(trimmed) {
		return "", respond.NewAppError(
			http.StatusBadRequest,
			"VALIDATION_ERROR",
			"Validation failed",
			[]respond.FieldValidationIssue{{
				Field:       field,
				Constraints: []string{field + " must be 1..64 ASCII alphanumeric, '-' or '_' characters"},
			}},
		)
	}
	return trimmed, nil
}

func extractDecodeIssue(err error) respond.FieldValidationIssue {
	msg := err.Error()
	const unknownPrefix = `json: unknown field "`
	if strings.HasPrefix(msg, unknownPrefix) {
		field := strings.TrimSuffix(strings.TrimPrefix(msg, unknownPrefix), `"`)
		return respond.FieldValidationIssue{
			Field:       field,
			Constraints: []string{"unknown field '" + field + "' is not allowed"},
		}
	}
	return respond.FieldValidationIssue{
		Field:       "body",
		Constraints: []string{msg},
	}
}
