package handler

import (
	"errors"
	"net/http"

	"github.com/gin-gonic/gin"

	appauth "example.com/zealakit/gin-api/internal/application/auth"
	domain "example.com/zealakit/gin-api/internal/domain/auth"
	"example.com/zealakit/gin-api/internal/presentation/http/middleware"
	"example.com/zealakit/gin-api/internal/presentation/http/request"
	"example.com/zealakit/gin-api/internal/presentation/http/response"
)

type credentialsInput struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=8"`
}

// AuthHandler exposes register, login, and current-user endpoints on Gin.
type AuthHandler struct {
	service *appauth.Service
}

// NewAuthHandler constructs an AuthHandler.
func NewAuthHandler(service *appauth.Service) *AuthHandler {
	return &AuthHandler{service: service}
}

// CurrentUser extracts the authenticated Actor from Gin context.
func CurrentUser(c *gin.Context) (middleware.Actor, bool) {
	return middleware.ActorFromContext(c)
}

// Register handles POST /api/v1/auth/register.
func (h *AuthHandler) Register(c *gin.Context) {
	in, ok := request.BindStrictJSON[credentialsInput](c)
	if !ok {
		return
	}
	tokens, err := h.service.Register(in.Email, in.Password)
	if err != nil {
		writeAuthError(c, err)
		return
	}
	response.OK(c, http.StatusCreated, tokens)
}

// Login handles POST /api/v1/auth/login.
func (h *AuthHandler) Login(c *gin.Context) {
	in, ok := request.BindStrictJSON[credentialsInput](c)
	if !ok {
		return
	}
	tokens, err := h.service.Login(in.Email, in.Password)
	if err != nil {
		writeAuthError(c, err)
		return
	}
	response.OK(c, http.StatusOK, tokens)
}

// Me handles GET /api/v1/auth/me.
func (h *AuthHandler) Me(c *gin.Context) {
	actor, ok := CurrentUser(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required", nil)
		return
	}
	response.OK(c, http.StatusOK, actor)
}

func writeAuthError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, domain.ErrEmailExists):
		response.Error(c, http.StatusConflict, "CONFLICT", err.Error(), nil)
	case errors.Is(err, domain.ErrInvalidCredentials):
		response.Error(c, http.StatusUnauthorized, "UNAUTHORIZED", err.Error(), nil)
	case errors.Is(err, domain.ErrInvalidInput):
		response.Error(c, http.StatusBadRequest, "VALIDATION_ERROR", err.Error(), nil)
	default:
		_ = c.Error(err)
	}
}
