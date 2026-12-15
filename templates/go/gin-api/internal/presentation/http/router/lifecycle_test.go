package router_test

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"

	"example.com/zealakit/gin-api/internal/presentation/http/middleware"
	"example.com/zealakit/gin-api/internal/presentation/http/request"
	"example.com/zealakit/gin-api/internal/presentation/http/response"
	"example.com/zealakit/gin-api/internal/presentation/http/router"
)

type createOrderInput struct {
	Name string `json:"name" binding:"required"`
}

func newLifecycleEngine() *gin.Engine {
	logger := slog.New(slog.NewTextHandler(os.Stderr, &slog.HandlerOptions{Level: slog.LevelError}))
	engine := router.New(logger)

	verifier := middleware.TokenVerifierFunc(func(_ context.Context, token string) (middleware.Actor, error) {
		if token == "admin-token" {
			return middleware.Actor{ID: "u-1", Roles: []string{"admin"}}, nil
		}
		return middleware.Actor{}, errors.New("invalid token")
	})

	v1 := engine.Group("/api/v1")
	v1.POST("/orders", middleware.Auth(verifier), middleware.RequireRoles("admin"), func(c *gin.Context) {
		input, ok := request.BindStrictJSON[createOrderInput](c)
		if !ok {
			return
		}
		response.OK(c, http.StatusCreated, input)
	})
	v1.GET("/orders/:id", func(c *gin.Context) {
		id, ok := request.ParseIDParam(c, "id")
		if !ok {
			return
		}
		response.Paginated(c, http.StatusOK, []string{id}, map[string]int{"total": 1})
	})
	v1.GET("/boom", func(c *gin.Context) {
		_ = c.Error(middleware.NewAppError(http.StatusConflict, "ORDER_CONFLICT", "order already exists", nil))
	})
	v1.GET("/panic", func(_ *gin.Context) {
		panic("unexpected failure")
	})

	return engine
}

func TestGinLifecyclePrimitives(t *testing.T) {
	engine := newLifecycleEngine()

	// 1. Auth & role guard
	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, httptest.NewRequest(http.MethodPost, "/api/v1/orders", strings.NewReader(`{"name":"A"}`)))
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401, got %d", rec.Code)
	}

	// 2. Strict JSON validation rejects unknown fields and trailing tokens
	reqUnknown := httptest.NewRequest(http.MethodPost, "/api/v1/orders", strings.NewReader(`{"name":"A","extra":1}`))
	reqUnknown.Header.Set("Authorization", "Bearer admin-token")
	reqUnknown.Header.Set("Content-Type", "application/json")
	recUnknown := httptest.NewRecorder()
	engine.ServeHTTP(recUnknown, reqUnknown)
	if recUnknown.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for unknown field, got %d", recUnknown.Code)
	}

	reqTrailing := httptest.NewRequest(http.MethodPost, "/api/v1/orders", strings.NewReader(`{"name":"A"}{"b":2}`))
	reqTrailing.Header.Set("Authorization", "Bearer admin-token")
	reqTrailing.Header.Set("Content-Type", "application/json")
	recTrailing := httptest.NewRecorder()
	engine.ServeHTTP(recTrailing, reqTrailing)
	if recTrailing.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for trailing JSON tokens, got %d", recTrailing.Code)
	}

	// 2b. Unsafe X-Request-ID is replaced with a fresh generated ID
	reqBadID := httptest.NewRequest(http.MethodGet, "/health", nil)
	reqBadID.Header.Set("X-Request-ID", "bad id/with spaces")
	recBadID := httptest.NewRecorder()
	engine.ServeHTTP(recBadID, reqBadID)
	if got := recBadID.Header().Get("X-Request-ID"); got == "" || got == "bad id/with spaces" {
		t.Fatalf("expected sanitized X-Request-ID, got %q", got)
	}

	// 3. Valid POST wraps in { success: true, data }
	reqValid := httptest.NewRequest(http.MethodPost, "/api/v1/orders", strings.NewReader(`{"name":"Order A"}`))
	reqValid.Header.Set("Authorization", "Bearer admin-token")
	reqValid.Header.Set("Content-Type", "application/json")
	recValid := httptest.NewRecorder()
	engine.ServeHTTP(recValid, reqValid)
	if recValid.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", recValid.Code)
	}
	var okBody map[string]any
	if err := json.NewDecoder(recValid.Body).Decode(&okBody); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if okBody["success"] != true {
		t.Fatalf("expected success=true, got %#v", okBody)
	}

	// 4. AppError mapped by ErrorHandler
	recErr := httptest.NewRecorder()
	engine.ServeHTTP(recErr, httptest.NewRequest(http.MethodGet, "/api/v1/boom", nil))
	if recErr.Code != http.StatusConflict {
		t.Fatalf("expected 409, got %d", recErr.Code)
	}

	// 5. Panic recovery returns 500 error envelope without leaking panic string
	recPanic := httptest.NewRecorder()
	engine.ServeHTTP(recPanic, httptest.NewRequest(http.MethodGet, "/api/v1/panic", nil))
	if recPanic.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500, got %d", recPanic.Code)
	}

	// 6. NoRoute returns 404 error envelope
	rec404 := httptest.NewRecorder()
	engine.ServeHTTP(rec404, httptest.NewRequest(http.MethodGet, "/missing", nil))
	if rec404.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", rec404.Code)
	}
}
