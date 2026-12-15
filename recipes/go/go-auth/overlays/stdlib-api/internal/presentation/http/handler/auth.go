package handler

import (
	"errors"
	"net/http"
	"strings"

	appauth "example.com/zealakit/stdlib-api/internal/application/auth"
	domain "example.com/zealakit/stdlib-api/internal/domain/auth"
	"example.com/zealakit/stdlib-api/internal/presentation/http/middleware"
	"example.com/zealakit/stdlib-api/internal/presentation/http/request"
	"example.com/zealakit/stdlib-api/internal/presentation/http/respond"
)

type credentialsInput struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (c *credentialsInput) Validate() []respond.FieldValidationIssue {
	var issues []respond.FieldValidationIssue
	email := strings.TrimSpace(c.Email)
	if !strings.Contains(email, "@") || len(email) < 5 {
		issues = append(issues, respond.FieldValidationIssue{
			Field:       "email",
			Constraints: []string{"email must be a valid email address"},
		})
	}
	if len(c.Password) < 8 {
		issues = append(issues, respond.FieldValidationIssue{
			Field:       "password",
			Constraints: []string{"password must be at least 8 characters"},
		})
	}
	return issues
}

// AuthHandler exposes register, login, and current-user endpoints on net/http.
type AuthHandler struct {
	service *appauth.Service
}

// NewAuthHandler constructs an AuthHandler.
func NewAuthHandler(service *appauth.Service) *AuthHandler {
	return &AuthHandler{service: service}
}

// CurrentUser extracts the authenticated Actor from the request context.
func CurrentUser(r *http.Request) (*middleware.Actor, bool) {
	return middleware.ActorFromContext(r.Context())
}

// Register handles POST /api/v1/auth/register.
func (h *AuthHandler) Register(w http.ResponseWriter, r *http.Request) error {
	var in credentialsInput
	if err := request.DecodeStrictJSON(r, &in); err != nil {
		return err
	}
	tokens, err := h.service.Register(in.Email, in.Password)
	if err != nil {
		return mapAuthError(err)
	}
	respond.Created(w, tokens)
	return nil
}

// Login handles POST /api/v1/auth/login.
func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) error {
	var in credentialsInput
	if err := request.DecodeStrictJSON(r, &in); err != nil {
		return err
	}
	tokens, err := h.service.Login(in.Email, in.Password)
	if err != nil {
		return mapAuthError(err)
	}
	respond.OK(w, tokens)
	return nil
}

// Me handles GET /api/v1/auth/me.
func (h *AuthHandler) Me(w http.ResponseWriter, r *http.Request) error {
	actor, ok := CurrentUser(r)
	if !ok {
		return respond.NewAppError(http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required", nil)
	}
	respond.OK(w, actor)
	return nil
}

func mapAuthError(err error) error {
	switch {
	case errors.Is(err, domain.ErrEmailExists):
		return respond.NewAppError(http.StatusConflict, "CONFLICT", err.Error(), nil)
	case errors.Is(err, domain.ErrInvalidCredentials):
		return respond.NewAppError(http.StatusUnauthorized, "UNAUTHORIZED", err.Error(), nil)
	case errors.Is(err, domain.ErrInvalidInput):
		return respond.NewAppError(http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil)
	default:
		return err
	}
}
