package persistence

import (
	"sync"

	domain "example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/auth"
)

// MemoryUserRepository is an in-memory UserRepository for local development and tests.
type MemoryUserRepository struct {
	mu    sync.RWMutex
	users map[string]domain.UserAccount
}

// NewMemoryUserRepository constructs an empty MemoryUserRepository.
func NewMemoryUserRepository() *MemoryUserRepository {
	return &MemoryUserRepository{users: make(map[string]domain.UserAccount)}
}

// FindByEmail looks up a user by normalized email.
func (r *MemoryUserRepository) FindByEmail(email string) (domain.UserAccount, bool, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	u, ok := r.users[email]
	return u, ok, nil
}

// Create stores a new UserAccount or returns ErrEmailExists.
func (r *MemoryUserRepository) Create(user domain.UserAccount) (domain.UserAccount, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	if _, exists := r.users[user.Email]; exists {
		return domain.UserAccount{}, domain.ErrEmailExists
	}
	r.users[user.Email] = user
	return user, nil
}
