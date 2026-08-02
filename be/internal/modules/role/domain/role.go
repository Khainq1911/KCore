package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

type CreateRoleRequestDTO struct {
	Code   string `json:"code" binding:"required"`
	Name   string `json:"name" binding:"required"`
	Status string `json:"status"`
}

type UpdateRoleRequestDTO struct {
	Code   string `json:"code"`
	Name   string `json:"name"`
	Status string `json:"status"`
}

type RoleResponseDTO struct {
	ID        uuid.UUID `json:"id"`
	Code      string    `json:"code"`
	Name      string    `json:"name"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type RoleRepository interface {
	Create(ctx context.Context, role *models.Role) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Role, error)
	GetAll(ctx context.Context) ([]models.Role, error)
	Update(ctx context.Context, role *models.Role) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type RoleUsecase interface {
	CreateRole(ctx context.Context, req *CreateRoleRequestDTO) (*RoleResponseDTO, error)
	GetRoleByID(ctx context.Context, id uuid.UUID) (*RoleResponseDTO, error)
	GetAllRoles(ctx context.Context) ([]RoleResponseDTO, error)
	UpdateRole(ctx context.Context, id uuid.UUID, req *UpdateRoleRequestDTO) (*RoleResponseDTO, error)
	DeleteRole(ctx context.Context, id uuid.UUID) error
}
