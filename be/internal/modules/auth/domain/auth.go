package domain

import (
	"context"
)

type RegisterRequestDTO struct {
	Name     string `json:"name" binding:"required"`
	Phone    string `json:"phone"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type RegisterResponseDTO struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
}

type LoginRequestDTO struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type LoginResponseDTO struct {
	Token        string `json:"token"`
	RefreshToken string `json:"refresh_token"`
}

type GoogleLoginRequestDTO struct {
	IDToken string `json:"id_token" binding:"required"`
}

type RefreshTokenRequestDTO struct {
	RefreshToken string `json:"refresh_token" binding:"required"`
}

type RefreshTokenResponseDTO struct {
	Token        string `json:"token"`
	RefreshToken string `json:"refresh_token,omitempty"`
}

type AuthUsecase interface {
	Login(ctx context.Context, req *LoginRequestDTO) (*LoginResponseDTO, error)
	GoogleLogin(ctx context.Context, req *GoogleLoginRequestDTO) (*LoginResponseDTO, error)
	Register(ctx context.Context, req *RegisterRequestDTO) (*RegisterResponseDTO, error)
	RefreshToken(ctx context.Context, req *RefreshTokenRequestDTO) (*RefreshTokenResponseDTO, error)
}
