package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

type CreatePermissionRequestDTO struct {
	Code   string `json:"code" binding:"required"`
	Name   string `json:"name" binding:"required"`
	Path   string `json:"path" binding:"required"`
	Method string `json:"method" binding:"required"`
	Status string `json:"status"`
}

type UpdatePermissionRequestDTO struct {
	Code   string `json:"code"`
	Name   string `json:"name"`
	Path   string `json:"path"`
	Method string `json:"method"`
	Status string `json:"status"`
}

type PermissionResponseDTO struct {
	ID        uuid.UUID `json:"id"`
	Code      string    `json:"code"`
	Name      string    `json:"name"`
	Path      string    `json:"path"`
	Method    string    `json:"method"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type GetPermissionsQueryDTO struct {
	Page   int    `form:"page,default=1"`
	Limit  int    `form:"limit,default=10"`
	Search string `form:"search"`
	Status string `form:"status"`
}

type PaginatedPermissionResponseDTO struct {
	Items      []PermissionResponseDTO `json:"items"`
	TotalCount int64                   `json:"total_count"`
	Page       int                     `json:"page"`
	Limit      int                     `json:"limit"`
	TotalPages int                     `json:"total_pages"`
}

type PermissionRepository interface {
	Create(ctx context.Context, permission *models.Permission) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Permission, error)
	GetAll(ctx context.Context, query *GetPermissionsQueryDTO) ([]models.Permission, int64, error)
	FindAll(ctx context.Context) ([]models.Permission, error)
	Update(ctx context.Context, permission *models.Permission) error
	Delete(ctx context.Context, id uuid.UUID) error
	DeleteMultiple(ctx context.Context, ids []uuid.UUID) error
	UpsertAll(ctx context.Context, permissions []models.Permission) error
	AssignAllToAdmin(ctx context.Context, permissions []models.Permission) error
}

type PermissionUsecase interface {
	CreatePermission(ctx context.Context, req *CreatePermissionRequestDTO) (*PermissionResponseDTO, error)
	GetPermissionByID(ctx context.Context, id uuid.UUID) (*PermissionResponseDTO, error)
	GetAllPermissions(ctx context.Context, query *GetPermissionsQueryDTO) (*PaginatedPermissionResponseDTO, error)
	UpdatePermission(ctx context.Context, id uuid.UUID, req *UpdatePermissionRequestDTO) (*PermissionResponseDTO, error)
	DeletePermission(ctx context.Context, id uuid.UUID) error
	SyncPermissions(ctx context.Context) error
}
