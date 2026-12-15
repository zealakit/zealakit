package security_test

import (
	"testing"

	appauth "example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/application/auth"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/infrastructure/persistence"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/infrastructure/security"
)

func TestRegisterLoginAndJWTRoundtrip(t *testing.T) {
	jwtSvc := security.NewJWTTokenService("test-secret", 3600)
	svc := appauth.NewService(
		persistence.NewMemoryUserRepository(),
		security.PBKDF2Hasher{},
		jwtSvc,
	)

	tokens, err := svc.Register("alice@example.com", "strong-password-1")
	if err != nil {
		t.Fatalf("register: %v", err)
	}
	actor, ok := jwtSvc.Verify(tokens.AccessToken)
	if !ok || actor.ID == "" || len(actor.Roles) == 0 {
		t.Fatalf("verify failed: ok=%v actor=%+v", ok, actor)
	}

	logged, err := svc.Login("alice@example.com", "strong-password-1")
	if err != nil {
		t.Fatalf("login: %v", err)
	}
	if _, ok := jwtSvc.Verify(logged.AccessToken); !ok {
		t.Fatalf("expected valid token on login")
	}

	if _, err := svc.Login("alice@example.com", "wrong-password"); err == nil {
		t.Fatalf("expected error on wrong password")
	}
}
