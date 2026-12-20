package usecase

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"golang.org/x/crypto/bcrypt"
	"math"
	"regexp"
	"time"

	"github.com/google/uuid"
	"github.com/pquerna/otp"
	"github.com/pquerna/otp/totp"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"personal-life/internal/models"
	"personal-life/internal/modules/auth/domain"
	authRepo "personal-life/internal/modules/auth/repository/postgres"
	userDomain "personal-life/internal/modules/user/domain"
)

type SecurityConfig struct {
	Repository        *authRepo.SecurityRepository
	Limiter           domain.LoginLimiter
	EncryptionKey     string
	DummyPasswordHash string
}

func NewSecureAuthUsecase(userRepo userDomain.UserRepository, jwtSecret, refreshSecret, googleClientID string, config SecurityConfig) (domain.AuthUsecase, error) {
	key, err := base64.StdEncoding.DecodeString(config.EncryptionKey)
	if err != nil || len(key) != 32 {
		return nil, errors.New("MFA_ENCRYPTION_KEY must be standard Base64 encoding of 32 random bytes")
	}
	if config.Repository == nil || config.Limiter == nil {
		return nil, errors.New("authentication security dependencies are required")
	}
	if err := validateDummyPasswordHash(config.DummyPasswordHash); err != nil {
		return nil, err
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, err
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return nil, err
	}
	u := newAuthUsecase(userRepo, jwtSecret, refreshSecret, googleClientID)
	u.security = config.Repository
	u.limiter = config.Limiter
	u.aead = aead
	u.dummyPasswordHash = []byte(config.DummyPasswordHash)
	return u, nil
}

var dummyBcryptPattern = regexp.MustCompile(`^\$2[aby]\$[0-9]{2}\$[./A-Za-z0-9]{53}$`)

func validateDummyPasswordHash(hash string) error {
	cost, err := bcrypt.Cost([]byte(hash))
	if err != nil || !dummyBcryptPattern.MatchString(hash) || cost != bcrypt.DefaultCost {
		return errors.New("DUMMY_BCRYPT_HASH must be a valid bcrypt hash with cost 10")
	}
	err = bcrypt.CompareHashAndPassword([]byte(hash), []byte("dummy-hash-startup-validation"))
	if err != nil && !errors.Is(err, bcrypt.ErrMismatchedHashAndPassword) {
		return errors.New("DUMMY_BCRYPT_HASH must be a valid bcrypt hash with cost 10")
	}
	return nil
}

func randomToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}
func tokenHash(raw string) string {
	hash := sha256.Sum256([]byte(raw))
	return hex.EncodeToString(hash[:])
}
func (u *authUsecase) encryptSecret(secret string, userID uuid.UUID) (string, error) {
	nonce := make([]byte, u.aead.NonceSize())
	if _, err := rand.Read(nonce); err != nil {
		return "", err
	}
	return base64.StdEncoding.EncodeToString(u.aead.Seal(nonce, nonce, []byte(secret), []byte(userID.String()))), nil
}
func (u *authUsecase) decryptSecret(value string, userID uuid.UUID) (string, error) {
	b, err := base64.StdEncoding.DecodeString(value)
	if err != nil || len(b) < u.aead.NonceSize() {
		return "", errors.New("invalid encrypted MFA credential")
	}
	plain, err := u.aead.Open(nil, b[:u.aead.NonceSize()], b[u.aead.NonceSize():], []byte(userID.String()))
	return string(plain), err
}
func dbNow(tx *gorm.DB) (time.Time, error) {
	var now time.Time
	err := tx.Raw("SELECT clock_timestamp()").Scan(&now).Error
	return now, err
}
func active(user *models.User) error {
	if user.Status != "active" {
		return domain.Unauthorized()
	}
	return nil
}
func checkMFALock(tx *gorm.DB, user *models.User, now time.Time) error {
	if user.MFALockedUntil != nil && now.Before(*user.MFALockedUntil) {
		return domain.Locked(int(math.Ceil(user.MFALockedUntil.Sub(now).Seconds())))
	}
	if user.MFALockedUntil != nil {
		user.MFAFailedAttempts = 0
		user.MFALockedUntil = nil
		return saveMFAState(tx, user)
	}
	return nil
}
func saveMFAState(tx *gorm.DB, user *models.User) error {
	return tx.Model(user).Updates(map[string]interface{}{"mfa_enabled": user.MFAEnabled, "mfa_failed_attempts": user.MFAFailedAttempts, "mfa_locked_until": user.MFALockedUntil}).Error
}
func failedProof(tx *gorm.DB, user *models.User, now time.Time) (bool, error) {
	user.MFAFailedAttempts++
	if user.MFAFailedAttempts >= 5 {
		until := now.Add(15 * time.Minute)
		user.MFALockedUntil = &until
	}
	if err := saveMFAState(tx, user); err != nil {
		return false, err
	}
	if user.MFALockedUntil != nil {
		return true, domain.Locked(900)
	}
	return true, domain.Unauthorized()
}
func resetProof(tx *gorm.DB, user *models.User) error {
	user.MFAFailedAttempts = 0
	user.MFALockedUntil = nil
	return saveMFAState(tx, user)
}

func (u *authUsecase) completeLogin(ctx context.Context, original *models.User) (*domain.LoginResponseDTO, error) {
	var result *domain.LoginResponseDTO
	err := u.security.WithUser(ctx, original.ID, func(tx *gorm.DB, user *models.User) (bool, error) {
		if err := active(user); err != nil {
			return false, err
		}
		if !user.MFAEnabled {
			user.Roles = original.Roles
			var err error
			result, err = u.issueTokens(user)
			return false, err
		}
		now, err := dbNow(tx)
		if err != nil {
			return false, err
		}
		if err := checkMFALock(tx, user, now); err != nil {
			return false, err
		}
		// One live challenge per user bounds storage and makes older sign-in attempts unusable.
		if err := tx.Where("user_id = ? AND purpose = ?", user.ID, "login_challenge").Delete(&models.MFAToken{}).Error; err != nil {
			return false, err
		}
		raw, err := randomToken()
		if err != nil {
			return false, err
		}
		expires := now.Add(5 * time.Minute)
		err = tx.Create(&models.MFAToken{ID: uuid.New(), UserID: user.ID, Purpose: "login_challenge", TokenHash: tokenHash(raw), ExpiresAt: &expires}).Error
		result = &domain.LoginResponseDTO{MFARequired: true, ChallengeToken: raw, ExpiresIn: 300}
		return false, err
	})
	return result, err
}

func (u *authUsecase) MFAStatus(ctx context.Context, id uuid.UUID) (*domain.MFAStatus, error) {
	result := &domain.MFAStatus{}
	err := u.security.WithUser(ctx, id, func(tx *gorm.DB, user *models.User) (bool, error) {
		if err := active(user); err != nil {
			return false, err
		}
		result.Enabled = user.MFAEnabled
		err := tx.Model(&models.MFAToken{}).Where("user_id = ? AND purpose = ? AND consumed_at IS NULL", id, "recovery_code").Count(&result.RecoveryCodesRemaining).Error
		return false, err
	})
	return result, err
}

func (u *authUsecase) SetupMFA(ctx context.Context, id uuid.UUID) (*domain.MFASetup, error) {
	var result *domain.MFASetup
	err := u.security.WithUser(ctx, id, func(tx *gorm.DB, user *models.User) (bool, error) {
		if err := active(user); err != nil {
			return false, err
		}
		if user.MFAEnabled {
			return false, &domain.SecurityError{Status: 409, Message: "MFA đã được bật"}
		}
		now, err := dbNow(tx)
		if err != nil {
			return false, err
		}
		if err := checkMFALock(tx, user, now); err != nil {
			return false, err
		}
		key, err := totp.Generate(totp.GenerateOpts{Issuer: "Personal Life", AccountName: user.Email, SecretSize: 20})
		if err != nil {
			return false, err
		}
		encrypted, err := u.encryptSecret(key.Secret(), id)
		if err != nil {
			return false, err
		}
		expires := now.Add(10 * time.Minute)
		credential := models.UserMFACredential{UserID: id, EncryptedSecret: encrypted, EnrollmentExpiresAt: &expires, LastUsedStep: -1}
		err = tx.Clauses(clause.OnConflict{Columns: []clause.Column{{Name: "user_id"}}, DoUpdates: clause.AssignmentColumns([]string{"encrypted_secret", "enrollment_expires_at", "confirmed_at", "last_used_step"})}).Create(&credential).Error
		result = &domain.MFASetup{Secret: key.Secret(), OTPAuthURI: key.URL(), ExpiresAt: expires}
		return false, err
	})
	return result, err
}

// validateProof is called under the user lock; accepted TOTP timesteps and recovery
// codes are persisted in the same transaction as the operation they authorize.
func (u *authUsecase) validateProof(tx *gorm.DB, user *models.User, credential *models.UserMFACredential, proof domain.MFAProof, now time.Time, allowRecovery bool) (bool, error) {
	if (proof.Code == "") == (proof.RecoveryCode == "") {
		return false, nil
	}
	if proof.RecoveryCode != "" {
		if !allowRecovery {
			return false, nil
		}
		res := tx.Model(&models.MFAToken{}).Where("user_id = ? AND purpose = ? AND token_hash = ? AND consumed_at IS NULL", user.ID, "recovery_code", tokenHash(proof.RecoveryCode)).Update("consumed_at", now)
		return res.RowsAffected == 1, res.Error
	}
	secret, err := u.decryptSecret(credential.EncryptedSecret, user.ID)
	if err != nil {
		return false, err
	}
	for _, offset := range []int64{0, -1, 1} {
		step := now.Unix()/30 + offset
		if step <= credential.LastUsedStep {
			continue
		}
		ok, err := totp.ValidateCustom(proof.Code, secret, time.Unix(step*30, 0), totp.ValidateOpts{Period: 30, Skew: 0, Digits: otp.DigitsSix, Algorithm: otp.AlgorithmSHA1})
		if err != nil {
			return false, nil
		}
		if ok {
			return true, tx.Model(credential).Update("last_used_step", step).Error
		}
	}
	return false, nil
}

func (u *authUsecase) VerifyMFA(ctx context.Context, req *domain.MFAVerifyRequest) (*domain.LoginResponseDTO, error) {
	id, err := u.security.ChallengeUser(ctx, tokenHash(req.ChallengeToken))
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.Unauthorized()
	}
	if err != nil {
		return nil, err
	}
	var result *domain.LoginResponseDTO
	err = u.security.WithUser(ctx, id, func(tx *gorm.DB, user *models.User) (bool, error) {
		if err := active(user); err != nil {
			return false, err
		}
		if !user.MFAEnabled {
			return false, domain.Unauthorized()
		}
		now, err := dbNow(tx)
		if err != nil {
			return false, err
		}
		if err := checkMFALock(tx, user, now); err != nil {
			return false, err
		}
		var challenge models.MFAToken
		err = tx.Where("user_id = ? AND token_hash = ? AND purpose = ? AND consumed_at IS NULL AND expires_at > ?", id, tokenHash(req.ChallengeToken), "login_challenge", now).First(&challenge).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return false, domain.Unauthorized()
		}
		if err != nil {
			return false, err
		}
		var credential models.UserMFACredential
		if err := tx.First(&credential, "user_id = ? AND confirmed_at IS NOT NULL", id).Error; err != nil {
			return false, err
		}
		valid, err := u.validateProof(tx, user, &credential, req.MFAProof, now, true)
		if err != nil {
			return false, err
		}
		if !valid {
			return failedProof(tx, user, now)
		}
		if err := resetProof(tx, user); err != nil {
			return false, err
		}
		if err := tx.Model(&challenge).Update("consumed_at", now).Error; err != nil {
			return false, err
		}
		if err := tx.Model(user).Association("Roles").Find(&user.Roles); err != nil {
			return false, err
		}
		result, err = u.issueTokens(user)
		return false, err
	})
	return result, err
}

func (u *authUsecase) ManageMFA(ctx context.Context, id uuid.UUID, action string, proof domain.MFAProof) ([]string, error) {
	var codes []string
	err := u.security.WithUser(ctx, id, func(tx *gorm.DB, user *models.User) (bool, error) {
		if err := active(user); err != nil {
			return false, err
		}
		now, err := dbNow(tx)
		if err != nil {
			return false, err
		}
		if err := checkMFALock(tx, user, now); err != nil {
			return false, err
		}
		if action != "enable" && action != "disable" && action != "recovery-codes" {
			return false, domain.Unauthorized()
		}
		if (action == "enable") == user.MFAEnabled {
			return false, &domain.SecurityError{Status: 409, Message: "Trạng thái MFA đã thay đổi. Vui lòng tải lại."}
		}
		var credential models.UserMFACredential
		err = tx.First(&credential, "user_id = ?", id).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return false, domain.Unauthorized()
		}
		if err != nil {
			return false, err
		}
		if action == "enable" && (credential.EnrollmentExpiresAt == nil || !now.Before(*credential.EnrollmentExpiresAt)) {
			return false, domain.Unauthorized()
		}
		valid, err := u.validateProof(tx, user, &credential, proof, now, action != "enable")
		if err != nil {
			return false, err
		}
		if !valid {
			return failedProof(tx, user, now)
		}
		if action == "disable" {
			if err := tx.Delete(&credential).Error; err != nil {
				return false, err
			}
			if err := tx.Where("user_id = ?", id).Delete(&models.MFAToken{}).Error; err != nil {
				return false, err
			}
			user.MFAEnabled = false
		} else {
			if action == "enable" {
				user.MFAEnabled = true
				if err := tx.Model(&credential).Updates(map[string]interface{}{"confirmed_at": now, "enrollment_expires_at": nil}).Error; err != nil {
					return false, err
				}
			}
			if err := tx.Where("user_id = ? AND purpose = ?", id, "recovery_code").Delete(&models.MFAToken{}).Error; err != nil {
				return false, err
			}
			for i := 0; i < 10; i++ {
				raw, err := randomToken()
				if err != nil {
					return false, err
				}
				codes = append(codes, raw)
				if err := tx.Create(&models.MFAToken{ID: uuid.New(), UserID: id, Purpose: "recovery_code", TokenHash: tokenHash(raw)}).Error; err != nil {
					return false, err
				}
			}
		}
		return false, resetProof(tx, user)
	})
	return codes, err
}
