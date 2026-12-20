package usecase

import (
	"context"
	"crypto/cipher"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"personal-life/internal/models"
	"personal-life/internal/modules/auth/domain"
	authRepo "personal-life/internal/modules/auth/repository/postgres"
	userDomain "personal-life/internal/modules/user/domain"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"google.golang.org/api/idtoken"
	"gorm.io/gorm"
)

type authUsecase struct {
	security          *authRepo.SecurityRepository
	limiter           domain.LoginLimiter
	aead              cipher.AEAD
	dummyPasswordHash []byte
	userRepo          userDomain.UserRepository
	jwtSecret         []byte
	refreshSecret     []byte
	googleClientID    string
}

func newAuthUsecase(userRepo userDomain.UserRepository, jwtSecret, refreshSecret, googleClientID string) *authUsecase {
	return &authUsecase{
		userRepo:       userRepo,
		jwtSecret:      []byte(jwtSecret),
		refreshSecret:  []byte(refreshSecret),
		googleClientID: googleClientID,
	}
}

func (u *authUsecase) Login(ctx context.Context, req *domain.LoginRequestDTO) (*domain.LoginResponseDTO, error) {
	account := strings.ToLower(strings.TrimSpace(req.Email))
	if err := u.limiter.Check(ctx, account); err != nil {
		return nil, err
	}
	// Find user by email
	user, err := u.userRepo.GetByEmail(ctx, account)
	if err != nil {
		if !errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, err
		}
		// Match the bcrypt work for an existing account without exposing existence.
		_ = bcrypt.CompareHashAndPassword(u.dummyPasswordHash, []byte(req.Password))
		if err := u.limiter.Finish(ctx, account, false); err != nil {
			return nil, err
		}
		return nil, domain.Unauthorized()
	}
	if user.Status != "active" {
		return nil, errors.New("account is inactive")
	}

	// Compare password
	err = bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password))
	if err != nil {
		if err := u.limiter.Finish(ctx, account, false); err != nil {
			return nil, err
		}
		return nil, domain.Unauthorized()
	}
	if err := u.limiter.Finish(ctx, account, true); err != nil {
		return nil, err
	}
	return u.completeLogin(ctx, user)
}

func (u *authUsecase) GoogleLogin(ctx context.Context, req *domain.GoogleLoginRequestDTO) (*domain.LoginResponseDTO, error) {
	if strings.TrimSpace(u.googleClientID) == "" {
		return nil, errors.New("Google authentication is not configured")
	}

	payload, err := idtoken.Validate(ctx, req.IDToken, u.googleClientID)
	if err != nil || payload == nil {
		return nil, errors.New("invalid Google identity token")
	}
	emailClaim, emailOK := payloadClaimString(payload, "email")
	verifiedClaim, verifiedOK := payloadClaimBool(payload, "email_verified")
	if !emailOK || !verifiedOK || !verifiedClaim || payload.Issuer != "https://accounts.google.com" {
		return nil, errors.New("invalid Google identity token")
	}

	email := strings.ToLower(strings.TrimSpace(emailClaim))
	user, err := u.userRepo.GetByEmail(ctx, email)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		passwordBytes := make([]byte, 32)
		if _, err := rand.Read(passwordBytes); err != nil {
			return nil, errors.New("failed to create account")
		}
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(hex.EncodeToString(passwordBytes)), bcrypt.DefaultCost)
		if err != nil {
			return nil, errors.New("failed to create account")
		}
		user = &models.User{
			Name:     payloadClaimStringOrEmpty(payload, "name"),
			Email:    email,
			Password: string(hashedPassword),
			Status:   "active",
		}
		if user.Name == "" {
			user.Name = email
		}
		if err := u.userRepo.Create(ctx, user); err != nil {
			// A concurrent first login may have created the same email.
			if existing, lookupErr := u.userRepo.GetByEmail(ctx, email); lookupErr == nil {
				user = existing
			} else {
				return nil, err
			}
		}
	} else if err != nil {
		return nil, err
	}
	if err := u.assignDefaultRole(ctx, user); err != nil {
		return nil, err
	}

	if user.Status != "active" {
		return nil, errors.New("account is inactive")
	}
	return u.completeLogin(ctx, user)
}

func payloadClaimString(payload *idtoken.Payload, key string) (string, bool) {
	value, ok := payload.Claims[key].(string)
	return value, ok
}

func payloadClaimStringOrEmpty(payload *idtoken.Payload, key string) string {
	value, _ := payloadClaimString(payload, key)
	return value
}

func payloadClaimBool(payload *idtoken.Payload, key string) (bool, bool) {
	value, ok := payload.Claims[key].(bool)
	return value, ok
}

func (u *authUsecase) issueTokens(user *models.User) (*domain.LoginResponseDTO, error) {
	var roles []string
	for _, role := range user.Roles {
		if role.Status == "active" {
			roles = append(roles, role.Code)
		}
	}

	// Create access token (15 minutes expiration)
	accessClaims := models.JwtCustomClaims{
		UserID: user.ID.String(),
		Email:  user.Email,
		Name:   user.Name,
		Roles:  roles,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(15 * time.Minute)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, accessClaims)
	tokenString, err := token.SignedString(u.jwtSecret)
	if err != nil {
		return nil, errors.New("failed to generate token")
	}

	// Create refresh token (7 days expiration)
	refreshClaims := models.JwtCustomClaims{
		UserID: user.ID.String(),
		Email:  user.Email,
		Name:   user.Name,
		Roles:  roles,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(7 * 24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	refreshToken := jwt.NewWithClaims(jwt.SigningMethodHS256, refreshClaims)
	refreshTokenString, err := refreshToken.SignedString(u.refreshSecret)
	if err != nil {
		return nil, errors.New("failed to generate refresh token")
	}

	return &domain.LoginResponseDTO{
		Token:        tokenString,
		RefreshToken: refreshTokenString,
	}, nil
}

func (u *authUsecase) assignDefaultRole(ctx context.Context, user *models.User) error {
	for _, role := range user.Roles {
		if role.Status == "active" {
			return nil
		}
	}
	role, err := u.userRepo.GetRoleByCode(ctx, "USER")
	if err != nil {
		return errors.New("default user role is not configured")
	}
	return u.userRepo.AssignRoles(ctx, user, []models.Role{*role})
}

func (u *authUsecase) Register(ctx context.Context, req *domain.RegisterRequestDTO) (*domain.RegisterResponseDTO, error) {
	// Check if user already exists
	_, err := u.userRepo.GetByEmail(ctx, req.Email)
	if err == nil {
		return nil, errors.New("email already registered")
	} else if !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, err
	}

	// Hash password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, errors.New("failed to hash password")
	}

	// Create new user
	user := &models.User{
		Name:     req.Name,
		Phone:    req.Phone,
		Email:    req.Email,
		Password: string(hashedPassword),
		Status:   "active",
	}

	err = u.userRepo.Create(ctx, user)
	if err != nil {
		return nil, err
	}
	if err := u.assignDefaultRole(ctx, user); err != nil {
		return nil, err
	}

	return &domain.RegisterResponseDTO{
		ID:    user.ID.String(),
		Name:  user.Name,
		Email: user.Email,
	}, nil
}

func (u *authUsecase) RefreshToken(ctx context.Context, req *domain.RefreshTokenRequestDTO) (*domain.RefreshTokenResponseDTO, error) {
	token, err := jwt.ParseWithClaims(req.RefreshToken, &models.JwtCustomClaims{}, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, jwt.ErrSignatureInvalid
		}
		return u.refreshSecret, nil
	})
	if err != nil {
		return nil, err
	}

	claims, ok := token.Claims.(*models.JwtCustomClaims)
	if !ok {
		return nil, errors.New("invalid token claims")
	}
	if claims.ExpiresAt.Time.Before(time.Now()) {
		return nil, errors.New("token has expired")
	}

	accessClaims := models.JwtCustomClaims{
		UserID: claims.UserID,
		Email:  claims.Email,
		Name:   claims.Name,
		Roles:  claims.Roles,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(15 * time.Minute)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	accessToken, err := jwt.NewWithClaims(jwt.SigningMethodHS256, accessClaims).SignedString(u.jwtSecret)
	if err != nil {
		return nil, errors.New("failed to generate token")
	}

	return &domain.RefreshTokenResponseDTO{
		Token:        accessToken,
		RefreshToken: req.RefreshToken,
	}, nil
}
