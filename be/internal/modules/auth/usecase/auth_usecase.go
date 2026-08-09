package usecase

import (
	"context"
	"errors"
	"time"

	"personal-life/internal/models"
	"personal-life/internal/modules/auth/domain"
	userDomain "personal-life/internal/modules/user/domain"

	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type authUsecase struct {
	userRepo      userDomain.UserRepository
	jwtSecret     []byte
	refreshSecret []byte
}

func NewAuthUsecase(userRepo userDomain.UserRepository, jwtSecret, refreshSecret string) domain.AuthUsecase {
	return &authUsecase{
		userRepo:      userRepo,
		jwtSecret:     []byte(jwtSecret),
		refreshSecret: []byte(refreshSecret),
	}
}

func (u *authUsecase) Login(ctx context.Context, req *domain.LoginRequestDTO) (*domain.LoginResponseDTO, error) {
	// Find user by email
	user, err := u.userRepo.GetByEmail(ctx, req.Email)
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	// Compare password
	err = bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password))
	if err != nil {
		return nil, errors.New("invalid email or password")
	}

	var roles []string
	for _, role := range user.Roles {
		roles = append(roles, role.Code)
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
