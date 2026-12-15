package security

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"errors"
	"os"
	"strings"
	"testing"
	"time"

	domain "example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/domain/auth"
)

const pbkdf2Iterations = 100_000

// PBKDF2Hasher hashes and verifies passwords using stdlib PBKDF2-HMAC-SHA256.
type PBKDF2Hasher struct{}

// Hash derives a salted PBKDF2-HMAC-SHA256 hash.
func (PBKDF2Hasher) Hash(plain string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	dk := pbkdf2SHA256([]byte(plain), salt, pbkdf2Iterations, 32)
	return hex.EncodeToString(salt) + ":" + hex.EncodeToString(dk), nil
}

// Verify checks a plaintext password against a stored PBKDF2 hash.
func (PBKDF2Hasher) Verify(plain, storedHash string) bool {
	parts := strings.SplitN(storedHash, ":", 2)
	if len(parts) != 2 {
		return false
	}
	salt, err1 := hex.DecodeString(parts[0])
	expected, err2 := hex.DecodeString(parts[1])
	if err1 != nil || err2 != nil || len(expected) == 0 {
		return false
	}
	actual := pbkdf2SHA256([]byte(plain), salt, pbkdf2Iterations, len(expected))
	return subtle.ConstantTimeCompare(expected, actual) == 1
}

func pbkdf2SHA256(password, salt []byte, iter, keyLen int) []byte {
	prf := func(key, data []byte) []byte {
		mac := hmac.New(sha256.New, key)
		mac.Write(data)
		return mac.Sum(nil)
	}
	numBlocks := (keyLen + sha256.Size - 1) / sha256.Size
	var dk []byte
	for block := 1; block <= numBlocks; block++ {
		var be [4]byte
		binary.BigEndian.PutUint32(be[:], uint32(block))
		u := prf(password, append(append([]byte{}, salt...), be[:]...))
		t := append([]byte{}, u...)
		for i := 2; i <= iter; i++ {
			u = prf(password, u)
			for j := range t {
				t[j] ^= u[j]
			}
		}
		dk = append(dk, t...)
	}
	return dk[:keyLen]
}

type jwtClaims struct {
	Sub   string   `json:"sub"`
	Roles []string `json:"roles"`
	Iat   int64    `json:"iat"`
	Exp   int64    `json:"exp"`
}

// JWTTokenService signs and verifies HS256 JWTs using stdlib HMAC-SHA256.
type JWTTokenService struct {
	secret  []byte
	ttlSecs int64
}

// NewJWTTokenServiceFromEnv loads JWT_SECRET from the environment (failing closed outside development/test).
func NewJWTTokenServiceFromEnv() (*JWTTokenService, error) {
	appEnv := strings.TrimSpace(os.Getenv("APP_ENV"))
	isLocal := strings.EqualFold(appEnv, "development") ||
		strings.EqualFold(appEnv, "test") ||
		(appEnv == "" && testing.Testing())
	secret := strings.TrimSpace(os.Getenv("JWT_SECRET"))
	if secret == "" {
		if isLocal {
			secret = "dev-only-jwt-secret-override-via-env"
		} else {
			return nil, errors.New("JWT_SECRET must be set outside development/test")
		}
	} else if !isLocal && (secret == "dev-local-jwt-secret-change-me" || secret == "dev-only-jwt-secret-override-via-env" || len(secret) < 32) {
		return nil, errors.New("JWT_SECRET must be a strong secret (>= 32 bytes) outside development/test")
	}
	return &JWTTokenService{secret: []byte(secret), ttlSecs: 3600}, nil
}

// NewJWTTokenService constructs a JWTTokenService with an explicit secret and TTL.
func NewJWTTokenService(secret string, ttlSecs int64) *JWTTokenService {
	return &JWTTokenService{secret: []byte(secret), ttlSecs: ttlSecs}
}

// Issue signs an HS256 access token for the given Actor.
func (s *JWTTokenService) Issue(actor domain.Actor) (domain.AuthTokens, error) {
	now := time.Now().Unix()
	header := base64.RawURLEncoding.EncodeToString([]byte(`{"alg":"HS256","typ":"JWT"}`))
	payloadBytes, err := json.Marshal(jwtClaims{
		Sub:   actor.ID,
		Roles: actor.Roles,
		Iat:   now,
		Exp:   now + s.ttlSecs,
	})
	if err != nil {
		return domain.AuthTokens{}, err
	}
	payload := base64.RawURLEncoding.EncodeToString(payloadBytes)
	signingInput := header + "." + payload
	mac := hmac.New(sha256.New, s.secret)
	mac.Write([]byte(signingInput))
	sig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	return domain.AuthTokens{
		AccessToken:   signingInput + "." + sig,
		TokenType:     "Bearer",
		ExpiresInSecs: s.ttlSecs,
	}, nil
}

// Verify validates an HS256 JWT and returns the embedded Actor.
func (s *JWTTokenService) Verify(token string) (domain.Actor, bool) {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return domain.Actor{}, false
	}
	rawHeader, err := base64.RawURLEncoding.DecodeString(parts[0])
	if err != nil {
		return domain.Actor{}, false
	}
	var hdr struct {
		Alg string `json:"alg"`
	}
	if err := json.Unmarshal(rawHeader, &hdr); err != nil || hdr.Alg != "HS256" {
		return domain.Actor{}, false
	}
	signingInput := parts[0] + "." + parts[1]
	mac := hmac.New(sha256.New, s.secret)
	mac.Write([]byte(signingInput))
	expectedSig := base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
	if subtle.ConstantTimeCompare([]byte(parts[2]), []byte(expectedSig)) != 1 {
		return domain.Actor{}, false
	}
	rawPayload, err := base64.RawURLEncoding.DecodeString(parts[1])
	if err != nil {
		return domain.Actor{}, false
	}
	var claims jwtClaims
	if err := json.Unmarshal(rawPayload, &claims); err != nil {
		return domain.Actor{}, false
	}
	if claims.Sub == "" || claims.Exp <= time.Now().Unix() {
		return domain.Actor{}, false
	}
	return domain.Actor{ID: claims.Sub, Roles: claims.Roles}, true
}
