package domain

import (
	"context"
	"github.com/google/uuid"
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
	Token          string `json:"token,omitempty"`
	RefreshToken   string `json:"refresh_token,omitempty"`
	MFARequired    bool   `json:"mfa_required,omitempty"`
	ChallengeToken string `json:"challenge_token,omitempty"`
	ExpiresIn      int    `json:"expires_in,omitempty"`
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
	VerifyMFA(context.Context, *MFAVerifyRequest) (*LoginResponseDTO, error)
	MFAStatus(context.Context, uuid.UUID) (*MFAStatus, error)
	SetupMFA(context.Context, uuid.UUID) (*MFASetup, error)
	ManageMFA(context.Context, uuid.UUID, string, MFAProof) ([]string, error)
	Login(ctx context.Context, req *LoginRequestDTO) (*LoginResponseDTO, error)
	GoogleLogin(ctx context.Context, req *GoogleLoginRequestDTO) (*LoginResponseDTO, error)
	Register(ctx context.Context, req *RegisterRequestDTO) (*RegisterResponseDTO, error)
	RefreshToken(ctx context.Context, req *RefreshTokenRequestDTO) (*RefreshTokenResponseDTO, error)
}
