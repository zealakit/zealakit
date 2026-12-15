package middleware

import (
	"context"
	"slices"
	"strings"

	"github.com/gin-gonic/gin"

	"example.com/zealakit/gin-api/internal/presentation/http/response"
)

const actorContextKey = "http_actor"

// Actor represents an authenticated principal attached by Auth middleware.
type Actor struct {
	ID    string
	Roles []string
}

// TokenVerifier validates a bearer token and returns the authenticated Actor.
type TokenVerifier interface {
	Verify(ctx context.Context, token string) (Actor, error)
}

// TokenVerifierFunc adapts a plain function to TokenVerifier.
type TokenVerifierFunc func(ctx context.Context, token string) (Actor, error)

func (f TokenVerifierFunc) Verify(ctx context.Context, token string) (Actor, error) {
	return f(ctx, token)
}

// Auth validates Bearer tokens and stores the Actor on the Gin context.
func Auth(verifier TokenVerifier) gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
			response.Unauthorized(c, "missing or invalid authorization token")
			return
		}

		actor, err := verifier.Verify(c.Request.Context(), strings.TrimSpace(parts[1]))
		if err != nil {
			response.Unauthorized(c, "invalid or expired authorization token")
			return
		}

		c.Set(actorContextKey, actor)
		c.Next()
	}
}

// RequireRoles ensures the authenticated Actor holds at least one allowed role.
func RequireRoles(allowedRoles ...string) gin.HandlerFunc {
	return func(c *gin.Context) {
		actor, ok := ActorFromContext(c)
		if !ok {
			response.Unauthorized(c, "authentication required")
			return
		}

		if len(allowedRoles) > 0 {
			hasRole := slices.ContainsFunc(actor.Roles, func(role string) bool {
				return slices.Contains(allowedRoles, role)
			})
			if !hasRole {
				response.Forbidden(c, "insufficient permissions")
				return
			}
		}

		c.Next()
	}
}

// ActorFromContext retrieves the authenticated Actor from the Gin context.
func ActorFromContext(c *gin.Context) (Actor, bool) {
	raw, exists := c.Get(actorContextKey)
	if !exists {
		return Actor{}, false
	}
	actor, ok := raw.(Actor)
	return actor, ok
}
