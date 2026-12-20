package usecase

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"encoding/base64"
	"errors"
	"net/url"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/alicebob/miniredis/v2"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/pquerna/otp/totp"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
	"personal-life/internal/models"
	"personal-life/internal/modules/auth/domain"
	authRepo "personal-life/internal/modules/auth/repository/postgres"
	userDomain "personal-life/internal/modules/user/domain"
	userRepo "personal-life/internal/modules/user/repository/postgres"
	"personal-life/internal/shared/loginlimit"
)

func TestSecretEncryption(t *testing.T) {
	block, _ := aes.NewCipher(make([]byte, 32))
	aead, _ := cipher.NewGCM(block)
	u := &authUsecase{aead: aead}
	id := uuid.New()
	encrypted, err := u.encryptSecret("TESTSECRET", id)
	if err != nil {
		t.Fatal(err)
	}
	plain, err := u.decryptSecret(encrypted, id)
	if err != nil || plain != "TESTSECRET" {
		t.Fatalf("roundtrip: %v", err)
	}
	if _, err = u.decryptSecret(encrypted, uuid.New()); err == nil {
		t.Fatal("secret must be bound to account")
	}
	b, _ := base64.StdEncoding.DecodeString(encrypted)
	b[len(b)-1] ^= 1
	if _, err = u.decryptSecret(base64.StdEncoding.EncodeToString(b), id); err == nil {
		t.Fatal("tampering accepted")
	}
	if _, err = u.decryptSecret("short", id); err == nil {
		t.Fatal("invalid ciphertext accepted")
	}
}
func TestInvalidEncryptionConfig(t *testing.T) {
	for _, key := range []string{"", "invalid", base64.StdEncoding.EncodeToString(make([]byte, 16))} {
		if _, err := NewSecureAuthUsecase(nil, "a", "b", "", SecurityConfig{EncryptionKey: key}); err == nil {
			t.Fatal("invalid key accepted")
		}
	}
}

func TestDummyPasswordHashConfiguration(t *testing.T) {
	hash, err := bcrypt.GenerateFromPassword([]byte("dummy-test-password"), bcrypt.DefaultCost)
	if err != nil {
		t.Fatal(err)
	}
	if err := validateDummyPasswordHash(string(hash)); err != nil {
		t.Fatal(err)
	}
	lowCost, err := bcrypt.GenerateFromPassword([]byte("dummy-test-password"), bcrypt.MinCost)
	if err != nil {
		t.Fatal(err)
	}
	for _, invalid := range []string{"", "invalid", string(hash[:30]), string(lowCost), string(hash[:29]) + strings.Repeat("!", 31)} {
		if validateDummyPasswordHash(invalid) == nil {
			t.Fatal("invalid dummy hash accepted")
		}
	}
	limiter := &testLimiter{}
	service, err := NewSecureAuthUsecase(lookupFailureRepo{err: gorm.ErrRecordNotFound}, "access", "refresh", "", SecurityConfig{
		Repository: authRepo.NewSecurityRepository(&gorm.DB{}), Limiter: limiter,
		EncryptionKey: base64.StdEncoding.EncodeToString(make([]byte, 32)), DummyPasswordHash: string(hash),
	})
	if err != nil {
		t.Fatal(err)
	}
	// Even matching the dummy hash must never authenticate an unknown account.
	result, err := service.Login(context.Background(), &domain.LoginRequestDTO{Email: "missing@example.com", Password: "dummy-test-password"})
	if result != nil || securityStatus(err) != 401 || limiter.attempts != 1 {
		t.Fatal("unknown account authenticated or failure not counted", err)
	}
}
func securityStatus(err error) int {
	var security *domain.SecurityError
	if errors.As(err, &security) {
		return security.Status
	}
	if err != nil {
		return 500
	}
	return 0
}

type lookupFailureRepo struct {
	userDomain.UserRepository
	err error
}

func (r lookupFailureRepo) GetByEmail(context.Context, string) (*models.User, error) {
	return nil, r.err
}

type testLimiter struct {
	checkErr error
	attempts int
}

func (l *testLimiter) Check(context.Context, string) error        { return l.checkErr }
func (l *testLimiter) Finish(context.Context, string, bool) error { l.attempts++; return nil }
func TestLoginInfrastructureErrors(t *testing.T) {
	limiter := &testLimiter{}
	u := &authUsecase{userRepo: lookupFailureRepo{err: errors.New("database offline")}, limiter: limiter}
	if _, err := u.Login(context.Background(), &domain.LoginRequestDTO{Email: "test@example.com", Password: "bad"}); err == nil || limiter.attempts != 0 {
		t.Fatal("database errors must not count as incorrect passwords")
	}
	limiter.checkErr = &domain.SecurityError{Status: 503, Message: "unavailable"}
	if _, err := u.Login(context.Background(), &domain.LoginRequestDTO{Email: "test@example.com", Password: "bad"}); securityStatus(err) != 503 {
		t.Fatal(err)
	}
}

func integrationDB(t *testing.T) *gorm.DB {
	t.Helper()
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("set TEST_DATABASE_URL to run PostgreSQL MFA and migration integration tests")
	}
	open := func(dsn string) *gorm.DB {
		db, err := gorm.Open(postgres.New(postgres.Config{DSN: dsn, PreferSimpleProtocol: true}), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
		if err != nil {
			t.Fatal(err)
		}
		sql, _ := db.DB()
		t.Cleanup(func() { sql.Close() })
		return db
	}
	admin := open(dsn)
	schema := "auth_test_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	if err := admin.Exec("CREATE SCHEMA " + schema).Error; err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := admin.Exec("DROP SCHEMA " + schema + " CASCADE").Error; err != nil {
			t.Error(err)
		}
	})
	if strings.Contains(dsn, "://") {
		parsed, err := url.Parse(dsn)
		if err != nil {
			t.Fatal(err)
		}
		q := parsed.Query()
		q.Set("search_path", schema)
		parsed.RawQuery = q.Encode()
		dsn = parsed.String()
	} else {
		dsn += " search_path=" + schema
	}
	db := open(dsn)
	for _, path := range []string{"../../../../migrations/000001_init_table.up.sql", "../../../../migrations/000021_auth_security.up.sql"} {
		b, err := os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		if err = db.Exec(string(b)).Error; err != nil {
			t.Fatal(err)
		}
	}
	t.Cleanup(func() {
		b, err := os.ReadFile("../../../../migrations/000021_auth_security.down.sql")
		if err != nil {
			t.Error(err)
			return
		}
		if err = db.Exec(string(b)).Error; err != nil {
			t.Error(err)
		}
	})
	return db
}

func TestPostgresMFAFlow(t *testing.T) {
	db := integrationDB(t)
	ctx := context.Background()
	server := miniredis.RunT(t)
	client := redis.NewClient(&redis.Options{Addr: server.Addr()})
	defer client.Close()
	repo := userRepo.NewUserRepository(db)
	password, _ := bcrypt.GenerateFromPassword([]byte("valid-password"), bcrypt.MinCost)
	user := &models.User{ID: uuid.New(), Name: "Test", Email: "test@example.com", Password: string(password), Status: "active"}
	if err := repo.Create(ctx, user); err != nil {
		t.Fatal(err)
	}
	dummyHash, err := bcrypt.GenerateFromPassword([]byte("test-only-dummy-password"), bcrypt.DefaultCost)
	if err != nil {
		t.Fatal(err)
	}
	service, err := NewSecureAuthUsecase(repo, "access-test-secret", "refresh-test-secret", "", SecurityConfig{Repository: authRepo.NewSecurityRepository(db), Limiter: loginlimit.New(client), EncryptionKey: base64.StdEncoding.EncodeToString(make([]byte, 32)), DummyPasswordHash: string(dummyHash)})
	if err != nil {
		t.Fatal(err)
	}
	u := service.(*authUsecase)
	login := func() (*domain.LoginResponseDTO, error) {
		return u.Login(ctx, &domain.LoginRequestDTO{Email: " TEST@example.com ", Password: "valid-password"})
	}
	plain, err := login()
	if err != nil || plain.Token == "" {
		t.Fatalf("ordinary login: %v", err)
	}
	claims := &models.JwtCustomClaims{}
	if _, err := jwt.ParseWithClaims(plain.Token, claims, func(*jwt.Token) (interface{}, error) { return []byte("access-test-secret"), nil }); err != nil {
		t.Fatal(err)
	}
	if d := claims.ExpiresAt.Sub(claims.IssuedAt.Time); d != 15*time.Minute {
		t.Fatalf("access lifetime %v", d)
	}
	for i := 0; i < 4; i++ {
		_, err := u.Login(ctx, &domain.LoginRequestDTO{Email: user.Email, Password: "wrong"})
		if securityStatus(err) != 401 {
			t.Fatal(err)
		}
	}
	if _, err := login(); err != nil {
		t.Fatal("correct password should reset failures", err)
	}
	setup, err := u.SetupMFA(ctx, user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := u.ManageMFA(ctx, user.ID, "enable", domain.MFAProof{Code: "bad"}); securityStatus(err) != 401 {
		t.Fatal(err)
	}
	code, _ := totp.GenerateCode(setup.Secret, time.Now())
	codes, err := u.ManageMFA(ctx, user.ID, "enable", domain.MFAProof{Code: code})
	if err != nil || len(codes) != 10 {
		t.Fatalf("enable: %v codes=%d", err, len(codes))
	}
	// Profile/password writers can still hold the pre-enrollment snapshot.
	user.Name = "Updated profile"
	if err := repo.Update(ctx, user); err != nil {
		t.Fatal(err)
	}
	stateAfterProfile, err := u.MFAStatus(ctx, user.ID)
	if err != nil || !stateAfterProfile.Enabled {
		t.Fatal("stale profile save disabled MFA", err)
	}
	var stored models.UserMFACredential
	if err := db.First(&stored, "user_id = ?", user.ID).Error; err != nil {
		t.Fatal(err)
	}
	if strings.Contains(stored.EncryptedSecret, setup.Secret) {
		t.Fatal("plaintext secret stored")
	}
	challenge, err := login()
	if err != nil || !challenge.MFARequired || challenge.Token != "" || challenge.RefreshToken != "" {
		t.Fatalf("MFA gate: %+v %v", challenge, err)
	}
	if _, err := u.VerifyMFA(ctx, &domain.MFAVerifyRequest{ChallengeToken: challenge.ChallengeToken, MFAProof: domain.MFAProof{Code: code}}); securityStatus(err) != 401 {
		t.Fatal("TOTP replay accepted", err)
	}
	// The next timestep is accepted within the allowed clock tolerance.
	nextCode, err := totp.GenerateCode(setup.Secret, time.Now().Add(30*time.Second))
	if err != nil {
		t.Fatal(err)
	}
	verified, err := u.VerifyMFA(ctx, &domain.MFAVerifyRequest{ChallengeToken: challenge.ChallengeToken, MFAProof: domain.MFAProof{Code: nextCode}})
	if err != nil || verified.Token == "" {
		t.Fatal("valid TOTP did not complete login", err)
	}
	challenge, err = login()
	if err != nil {
		t.Fatal(err)
	}
	// Two concurrent submissions of the same recovery code and challenge: only one wins.
	var wg sync.WaitGroup
	results := make(chan error, 2)
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			res, err := u.VerifyMFA(ctx, &domain.MFAVerifyRequest{ChallengeToken: challenge.ChallengeToken, MFAProof: domain.MFAProof{RecoveryCode: codes[0]}})
			if err == nil && (res == nil || res.Token == "") {
				err = errors.New("missing JWT")
			}
			results <- err
		}()
	}
	wg.Wait()
	close(results)
	successes := 0
	for err := range results {
		if err == nil {
			successes++
		} else if securityStatus(err) != 401 {
			t.Fatal(err)
		}
	}
	if successes != 1 {
		t.Fatalf("successful redemptions %d", successes)
	}
	// The shared completion path used by Google must also require local MFA.
	current, err := repo.GetByEmail(ctx, user.Email)
	if err != nil {
		t.Fatal(err)
	}
	googleGate, err := u.completeLogin(ctx, current)
	if err != nil || !googleGate.MFARequired || googleGate.Token != "" {
		t.Fatal("Google completion bypass", err)
	}
	if _, err := u.VerifyMFA(ctx, &domain.MFAVerifyRequest{ChallengeToken: googleGate.ChallengeToken, MFAProof: domain.MFAProof{RecoveryCode: codes[0]}}); securityStatus(err) != 401 {
		t.Fatal("recovery replay accepted", err)
	}
	// Invalid attempts persist across newly issued challenges.
	for i := 0; i < 4; i++ {
		challenge, err = login()
		if err != nil {
			t.Fatal(err)
		}
		_, err = u.VerifyMFA(ctx, &domain.MFAVerifyRequest{ChallengeToken: challenge.ChallengeToken, MFAProof: domain.MFAProof{Code: "bad"}})
		want := 401
		if i == 3 {
			want = 429
		}
		if securityStatus(err) != want {
			t.Fatalf("MFA attempt %d: %v", i, err)
		}
	}
	if err := repo.Update(ctx, user); err != nil {
		t.Fatal(err)
	}
	if _, err := login(); securityStatus(err) != 429 {
		t.Fatal("challenge reset MFA lock", err)
	}
	if err := db.Model(user).Updates(map[string]interface{}{"mfa_locked_until": time.Now().Add(-time.Minute)}).Error; err != nil {
		t.Fatal(err)
	}
	challenge, err = login()
	if err != nil {
		t.Fatal(err)
	}
	if err := db.Model(&models.MFAToken{}).Where("token_hash = ?", tokenHash(challenge.ChallengeToken)).Update("expires_at", time.Now().Add(-time.Minute)).Error; err != nil {
		t.Fatal(err)
	}
	if _, err := u.VerifyMFA(ctx, &domain.MFAVerifyRequest{ChallengeToken: challenge.ChallengeToken, MFAProof: domain.MFAProof{RecoveryCode: codes[1]}}); securityStatus(err) != 401 {
		t.Fatal("expired challenge accepted", err)
	}
	replacement, err := u.ManageMFA(ctx, user.ID, "recovery-codes", domain.MFAProof{RecoveryCode: codes[1]})
	if err != nil || len(replacement) != 10 {
		t.Fatal("regenerate", err)
	}
	if _, err := u.ManageMFA(ctx, user.ID, "disable", domain.MFAProof{RecoveryCode: codes[2]}); securityStatus(err) != 401 {
		t.Fatal("old codes valid after regeneration", err)
	}
	if _, err := u.ManageMFA(ctx, user.ID, "disable", domain.MFAProof{RecoveryCode: replacement[0]}); err != nil {
		t.Fatal(err)
	}
	state, err := u.MFAStatus(ctx, user.ID)
	if err != nil || state.Enabled || state.RecoveryCodesRemaining != 0 {
		t.Fatal("disable did not clear MFA", err)
	}
	setup, err = u.SetupMFA(ctx, user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if err := db.Model(&models.UserMFACredential{}).Where("user_id = ?", user.ID).Update("enrollment_expires_at", time.Now().Add(-time.Minute)).Error; err != nil {
		t.Fatal(err)
	}
	code, _ = totp.GenerateCode(setup.Secret, time.Now())
	if _, err := u.ManageMFA(ctx, user.ID, "enable", domain.MFAProof{Code: code}); securityStatus(err) != 401 {
		t.Fatal("expired setup accepted", err)
	}
}
