package httpapi_test

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"example.com/zealakit/stdlib-api/internal/presentation/http/middleware"
	"example.com/zealakit/stdlib-api/internal/presentation/http/request"
	"example.com/zealakit/stdlib-api/internal/presentation/http/respond"
)

type echoInput struct {
	Message string `json:"message"`
}

func (e *echoInput) Validate() []respond.FieldValidationIssue {
	if strings.TrimSpace(e.Message) == "" {
		return []respond.FieldValidationIssue{{
			Field:       "message",
			Constraints: []string{"message must not be empty"},
		}}
	}
	return nil
}

func TestStdlibLifecycleEnvelopesValidationAuthAndErrorFilter(t *testing.T) {
	verify := func(_ context.Context, token string) (*middleware.Actor, error) {
		switch token {
		case "admin-token":
			return &middleware.Actor{ID: "admin-1", Roles: []string{"admin"}}, nil
		case "viewer-token":
			return &middleware.Actor{ID: "viewer-1", Roles: []string{"viewer"}}, nil
		default:
			return nil, nil
		}
	}

	mux := http.NewServeMux()
	mux.Handle("POST /api/v1/echo", middleware.AppHandler(func(w http.ResponseWriter, r *http.Request) error {
		var in echoInput
		if err := request.DecodeStrictJSON(r, &in); err != nil {
			return err
		}
		respond.OK(w, map[string]string{"message": strings.TrimSpace(in.Message)})
		return nil
	}))
	mux.Handle("GET /api/v1/items/{id}", middleware.AppHandler(func(w http.ResponseWriter, r *http.Request) error {
		id, err := request.ParseIDParam(r.PathValue("id"), "id")
		if err != nil {
			return err
		}
		respond.OK(w, map[string]string{"id": id})
		return nil
	}))
	mux.Handle("GET /raw/ping", http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		respond.RawText(w, http.StatusOK, "pong")
	}))
	mux.Handle("GET /api/v1/boom", middleware.AppHandler(func(_ http.ResponseWriter, _ *http.Request) error {
		return errors.New("sensitive db secret")
	}))
	adminHandler := middleware.RequireAuth(verify)(
		middleware.RequireRoles("admin")(
			middleware.AppHandler(func(w http.ResponseWriter, r *http.Request) error {
				actor, _ := middleware.ActorFromContext(r.Context())
				respond.OK(w, map[string]string{"actorId": actor.ID})
				return nil
			}),
		),
	)
	mux.Handle("GET /api/v1/admin/ping", adminHandler)

	handler := middleware.RequestID(mux)

	t.Run("unknown field rejected with structured field details", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPost, "/api/v1/echo", strings.NewReader(`{"message":"hi","extra":1}`))
		req.Header.Set("X-Request-ID", "trace-go-1")
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)

		if rec.Code != http.StatusBadRequest {
			t.Fatalf("status = %d, want 400", rec.Code)
		}
		if rec.Header().Get("X-Request-ID") != "trace-go-1" {
			t.Fatalf("request id header = %q", rec.Header().Get("X-Request-ID"))
		}
		var env respond.ErrorEnvelope
		if err := json.NewDecoder(rec.Body).Decode(&env); err != nil {
			t.Fatalf("decode: %v", err)
		}
		if env.Success || env.Code != "VALIDATION_ERROR" || env.Path != "/api/v1/echo" {
			t.Fatalf("unexpected envelope: %+v", env)
		}
	})

	t.Run("parse id rejects invalid chars and accepts valid id", func(t *testing.T) {
		badReq := httptest.NewRequest(http.MethodGet, "/api/v1/items/bad!id", nil)
		badRec := httptest.NewRecorder()
		handler.ServeHTTP(badRec, badReq)
		if badRec.Code != http.StatusBadRequest {
			t.Fatalf("status = %d, want 400", badRec.Code)
		}

		okReq := httptest.NewRequest(http.MethodGet, "/api/v1/items/order_42", nil)
		okRec := httptest.NewRecorder()
		handler.ServeHTTP(okRec, okReq)
		if okRec.Code != http.StatusOK {
			t.Fatalf("status = %d, want 200", okRec.Code)
		}
	})

	t.Run("raw text opt-out works", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodGet, "/raw/ping", nil)
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK || rec.Body.String() != "pong" {
			t.Fatalf("got %d %q", rec.Code, rec.Body.String())
		}
	})

	t.Run("auth and role guards enforce 401, 403, and 200", func(t *testing.T) {
		unauthRec := httptest.NewRecorder()
		handler.ServeHTTP(unauthRec, httptest.NewRequest(http.MethodGet, "/api/v1/admin/ping", nil))
		if unauthRec.Code != http.StatusUnauthorized {
			t.Fatalf("unauth status = %d, want 401", unauthRec.Code)
		}

		viewerReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin/ping", nil)
		viewerReq.Header.Set("Authorization", "Bearer viewer-token")
		viewerRec := httptest.NewRecorder()
		handler.ServeHTTP(viewerRec, viewerReq)
		if viewerRec.Code != http.StatusForbidden {
			t.Fatalf("viewer status = %d, want 403", viewerRec.Code)
		}

		adminReq := httptest.NewRequest(http.MethodGet, "/api/v1/admin/ping", nil)
		adminReq.Header.Set("Authorization", "Bearer admin-token")
		adminRec := httptest.NewRecorder()
		handler.ServeHTTP(adminRec, adminReq)
		if adminRec.Code != http.StatusOK {
			t.Fatalf("admin status = %d, want 200", adminRec.Code)
		}
	})

	t.Run("production error handler masks internal error details", func(t *testing.T) {
		t.Setenv("APP_ENV", "production")
		rec := httptest.NewRecorder()
		handler.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/api/v1/boom", nil))
		if rec.Code != http.StatusInternalServerError {
			t.Fatalf("status = %d, want 500", rec.Code)
		}
		var env respond.ErrorEnvelope
		if err := json.NewDecoder(rec.Body).Decode(&env); err != nil {
			t.Fatalf("decode: %v", err)
		}
		if env.Code != "INTERNAL_SERVER_ERROR" || env.Details != nil {
			t.Fatalf("expected masked internal error, got %+v", env)
		}
	})
}
