package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

type CreateUserRequestDTO struct {
	Name     string `json:"name" binding:"required"`
	Phone    string `json:"phone"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
	Status   string `json:"status"`
}

type UpdateUserRequestDTO struct {
	Name   string `json:"name"`
	Phone  string `json:"phone"`
	Email  string `json:"email"`
	Status string `json:"status"`
}

type UserResponseDTO struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	Phone     string    `json:"phone"`
	Email     string    `json:"email"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type UserRepository interface {
	Create(ctx context.Context, user *models.User) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.User, error)
	GetByEmail(ctx context.Context, email string) (*models.User, error)
	GetAll(ctx context.Context) ([]models.User, error)
	Update(ctx context.Context, user *models.User) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type UserUsecase interface {
	CreateUser(ctx context.Context, req *CreateUserRequestDTO) (*UserResponseDTO, error)
	GetUserByID(ctx context.Context, id uuid.UUID) (*UserResponseDTO, error)
	GetAllUsers(ctx context.Context) ([]UserResponseDTO, error)
	UpdateUser(ctx context.Context, id uuid.UUID, req *UpdateUserRequestDTO) (*UserResponseDTO, error)
	DeleteUser(ctx context.Context, id uuid.UUID) error
}
