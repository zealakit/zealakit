package router

import (
	"log/slog"

	"github.com/gin-gonic/gin"

	"example.com/zealakit/gin-api/internal/presentation/http/handler"
	"example.com/zealakit/gin-api/internal/presentation/http/middleware"
	"example.com/zealakit/gin-api/internal/presentation/http/response"
	// zealakit-protocol-imports
)

// New builds the Gin engine with middleware and routes.
// Uses gin.New() (not Default) so logging/recovery come from our slog middleware only.
func New(logger *slog.Logger) *gin.Engine {
	gin.SetMode(gin.ReleaseMode)

	engine := gin.New()
	engine.Use(
		middleware.SecurityHeaders(),
		middleware.RequestID(),
		middleware.Recovery(logger),
		middleware.Logging(logger),
		middleware.ErrorHandler(logger),
	)
	engine.NoRoute(func(c *gin.Context) {
		response.NotFound(c, "route not found")
	})

	engine.GET("/health", handler.Health)
	// zealakit-protocol-mounts

	return engine
}
