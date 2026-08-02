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
	userRepo  userDomain.UserRepository
	jwtSecret []byte
}

func NewAuthUsecase(userRepo userDomain.UserRepository, jwtSecret string) domain.AuthUsecase {
	return &authUsecase{
		userRepo:  userRepo,
		jwtSecret: []byte(jwtSecret),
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

	// Create JWT token
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": user.ID.String(),
		"email":   user.Email,
		"exp":     time.Now().Add(time.Hour * 24).Unix(), // 24 hours expiration
	})

	// Sign the token
	tokenString, err := token.SignedString(u.jwtSecret)
	if err != nil {
		return nil, errors.New("failed to generate token")
	}

	return &domain.LoginResponseDTO{
		Token: tokenString,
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
