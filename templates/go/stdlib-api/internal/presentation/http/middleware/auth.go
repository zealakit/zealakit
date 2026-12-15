package middleware

import (
	"context"
	"net/http"
	"strings"

	"example.com/zealakit/stdlib-api/internal/presentation/http/respond"
)

type actorContextKey struct{}

// Actor represents an authenticated caller decoupled from business services.
type Actor struct {
	ID    string
	Roles []string
}

// HasAnyRole returns true when allowed is empty or the actor holds at least one allowed role.
func (a *Actor) HasAnyRole(allowed ...string) bool {
	if len(allowed) == 0 {
		return true
	}
	for _, have := range a.Roles {
		for _, want := range allowed {
			if have == want {
				return true
			}
		}
	}
	return false
}

// TokenVerifier validates a raw Bearer token and returns the authenticated Actor.
type TokenVerifier func(ctx context.Context, token string) (*Actor, error)

// ActorFromContext extracts the authenticated Actor attached by RequireAuth.
func ActorFromContext(ctx context.Context) (*Actor, bool) {
	actor, ok := ctx.Value(actorContextKey{}).(*Actor)
	return actor, ok && actor != nil
}

// RequireAuth validates a Bearer Authorization header and stores the Actor on the request context.
func RequireAuth(verify TokenVerifier) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw := strings.TrimSpace(r.Header.Get("Authorization"))
			parts := strings.SplitN(raw, " ", 2)
			if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
				respond.WriteError(w, r, respond.NewAppError(http.StatusUnauthorized, "UNAUTHORIZED", "Missing or invalid authorization token", nil))
				return
			}

			actor, err := verify(r.Context(), strings.TrimSpace(parts[1]))
			if err != nil || actor == nil {
				respond.WriteError(w, r, respond.NewAppError(http.StatusUnauthorized, "UNAUTHORIZED", "Invalid or expired authorization token", nil))
				return
			}

			ctx := context.WithValue(r.Context(), actorContextKey{}, actor)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// RequireRoles enforces that the authenticated Actor holds at least one of the allowed roles.
func RequireRoles(allowed ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			actor, ok := ActorFromContext(r.Context())
			if !ok {
				respond.WriteError(w, r, respond.NewAppError(http.StatusUnauthorized, "UNAUTHORIZED", "Authentication required", nil))
				return
			}
			if !actor.HasAnyRole(allowed...) {
				respond.WriteError(w, r, respond.NewAppError(http.StatusForbidden, "FORBIDDEN", "Insufficient permissions", nil))
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
