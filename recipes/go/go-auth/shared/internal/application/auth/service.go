package auth

import (
	"fmt"
	"strings"
	"sync/atomic"

	domain "example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/auth"
)

var userSeq atomic.Uint64

// Service orchestrates registration and login use-cases.
type Service struct {
	users  domain.UserRepository
	hasher domain.PasswordHasher
	issuer domain.TokenIssuer
}

// NewService constructs a Service from domain ports.
func NewService(users domain.UserRepository, hasher domain.PasswordHasher, issuer domain.TokenIssuer) *Service {
	return &Service{users: users, hasher: hasher, issuer: issuer}
}

// Register creates a new user account and returns signed tokens.
func (s *Service) Register(email, password string) (domain.AuthTokens, error) {
	normalized := strings.ToLower(strings.TrimSpace(email))
	if !strings.Contains(normalized, "@") || len(normalized) < 5 || len(password) < 8 {
		return domain.AuthTokens{}, domain.ErrInvalidInput
	}

	if _, exists, err := s.users.FindByEmail(normalized); err != nil {
		return domain.AuthTokens{}, err
	} else if exists {
		return domain.AuthTokens{}, domain.ErrEmailExists
	}

	hash, err := s.hasher.Hash(password)
	if err != nil {
		return domain.AuthTokens{}, err
	}

	id := fmt.Sprintf("user-%d", userSeq.Add(1))
	saved, err := s.users.Create(domain.UserAccount{
		ID:           id,
		Email:        normalized,
		PasswordHash: hash,
		Roles:        []string{"user"},
	})
	if err != nil {
		return domain.AuthTokens{}, err
	}

	return s.issuer.Issue(domain.Actor{ID: saved.ID, Roles: saved.Roles})
}

const dummyPBKDF2Hash = "pbkdf2_sha256$100000$00112233445566778899aabbccddeeff$00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff"

// Login authenticates an existing user and returns signed tokens.
func (s *Service) Login(email, password string) (domain.AuthTokens, error) {
	normalized := strings.ToLower(strings.TrimSpace(email))
	if !strings.Contains(normalized, "@") || len(normalized) < 5 || len(password) < 8 {
		return domain.AuthTokens{}, domain.ErrInvalidInput
	}

	user, exists, err := s.users.FindByEmail(normalized)
	if err != nil {
		return domain.AuthTokens{}, err
	}
	hashToVerify := dummyPBKDF2Hash
	if exists {
		hashToVerify = user.PasswordHash
	}
	verified := s.hasher.Verify(password, hashToVerify)
	if !exists || !verified {
		return domain.AuthTokens{}, domain.ErrInvalidCredentials
	}

	return s.issuer.Issue(domain.Actor{ID: user.ID, Roles: user.Roles})
}
