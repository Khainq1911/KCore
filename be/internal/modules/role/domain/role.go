package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

type CreateRoleRequestDTO struct {
	Code          string      `json:"code" binding:"required"`
	Name          string      `json:"name" binding:"required"`
	Status        string      `json:"status"`
	PermissionIDs []uuid.UUID `json:"permission_ids"`
}

type UpdateRoleRequestDTO struct {
	Code          string      `json:"code"`
	Name          string      `json:"name"`
	Status        string      `json:"status"`
	PermissionIDs []uuid.UUID `json:"permission_ids"`
}

type RolePermissionResponseDTO struct {
	ID     uuid.UUID `json:"id"`
	Code   string    `json:"code"`
	Name   string    `json:"name"`
	Path   string    `json:"path"`
	Method string    `json:"method"`
}

type RoleResponseDTO struct {
	ID          uuid.UUID                     `json:"id"`
	Code        string                        `json:"code"`
	Name        string                        `json:"name"`
	Status      string                        `json:"status"`
	Permissions []RolePermissionResponseDTO `json:"permissions,omitempty"`
	CreatedAt   time.Time                     `json:"created_at"`
	UpdatedAt   time.Time                     `json:"updated_at"`
}

type GetRolesQueryDTO struct {
	Page   int    `form:"page,default=1"`
	Limit  int    `form:"limit,default=10"`
	Name   string `form:"name"`
	Status string `form:"status"`
}

type PaginatedRoleResponseDTO struct {
	Items      []RoleResponseDTO `json:"items"`
	TotalCount int64             `json:"total_count"`
	Page       int               `json:"page"`
	Limit      int               `json:"limit"`
	TotalPages int               `json:"total_pages"`
}

type RoleRepository interface {
	Create(ctx context.Context, role *models.Role, permissionIDs []uuid.UUID) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Role, error)
	GetAll(ctx context.Context, query *GetRolesQueryDTO) ([]models.Role, int64, error)
	Update(ctx context.Context, role *models.Role, permissionIDs []uuid.UUID) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type RoleUsecase interface {
	CreateRole(ctx context.Context, req *CreateRoleRequestDTO) (*RoleResponseDTO, error)
	GetRoleByID(ctx context.Context, id uuid.UUID) (*RoleResponseDTO, error)
	GetAllRoles(ctx context.Context, query *GetRolesQueryDTO) (*PaginatedRoleResponseDTO, error)
	UpdateRole(ctx context.Context, id uuid.UUID, req *UpdateRoleRequestDTO) (*RoleResponseDTO, error)
	DeleteRole(ctx context.Context, id uuid.UUID) error
}
