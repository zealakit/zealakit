package auth

import "errors"

var (
	ErrEmailExists        = errors.New("email is already registered")
	ErrInvalidCredentials = errors.New("invalid email or password")
	ErrInvalidInput       = errors.New("validation failed")
)

// UserAccount represents an authenticated user aggregate in the domain layer.
type UserAccount struct {
	ID           string
	Email        string
	PasswordHash string
	Roles        []string
}

// Actor represents verified caller identity and roles.
type Actor struct {
	ID    string   `json:"id"`
	Roles []string `json:"roles"`
}

// AuthTokens holds issued bearer credentials.
type AuthTokens struct {
	AccessToken   string `json:"accessToken"`
	TokenType     string `json:"tokenType"`
	ExpiresInSecs int64  `json:"expiresInSecs"`
}

// PasswordHasher defines password hashing/verification without coupling to crypto libs.
type PasswordHasher interface {
	Hash(plain string) (string, error)
	Verify(plain, storedHash string) bool
}

// TokenIssuer issues signed access tokens for an authenticated Actor.
type TokenIssuer interface {
	Issue(actor Actor) (AuthTokens, error)
}

// TokenVerifier validates a raw Bearer token into an Actor.
type TokenVerifier interface {
	Verify(token string) (Actor, bool)
}

// UserRepository persists and queries UserAccount aggregates.
type UserRepository interface {
	FindByEmail(email string) (UserAccount, bool, error)
	Create(user UserAccount) (UserAccount, error)
}
