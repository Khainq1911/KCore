package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "category:create", Name: "Create Category", Path: "/api/v1/categories", Method: "POST"},
	{Code: "category:view_all", Name: "View All Categories", Path: "/api/v1/categories", Method: "GET"},
	{Code: "category:view_by_id", Name: "View Category By ID", Path: "/api/v1/categories/:id", Method: "GET"},
	{Code: "category:update", Name: "Update Category", Path: "/api/v1/categories/:id", Method: "PUT"},
	{Code: "category:delete", Name: "Delete Category", Path: "/api/v1/categories/:id", Method: "DELETE"},
}

type CreateCategoryRequestDTO struct {
	OwnerType   models.OwnerType       `json:"owner_type"`
	UserID      *uuid.UUID             `json:"user_id,omitempty"`
	GroupID     *uuid.UUID             `json:"group_id,omitempty"`
	Type        models.TransactionType `json:"type" binding:"required"`
	Name        string                 `json:"name" binding:"required"`
	Code        string                 `json:"code" binding:"required"`
	Status      models.Status          `json:"status"`
	Description string                 `json:"description"`
}

type UpdateCategoryRequestDTO struct {
	Type        *models.TransactionType `json:"type"`
	Name        string                  `json:"name"`
	Status      models.Status           `json:"status"`
	Description string                  `json:"description"`
}

type CategoryResponseDTO struct {
	ID          uuid.UUID              `json:"id"`
	OwnerType   models.OwnerType       `json:"owner_type"`
	UserID      *uuid.UUID             `json:"user_id,omitempty"`
	GroupID     *uuid.UUID             `json:"group_id,omitempty"`
	Type        models.TransactionType `json:"type"`
	Name        string                 `json:"name"`
	Code        string                 `json:"code"`
	Status      models.Status          `json:"status"`
	Description string                 `json:"description"`
	CreatedBy   uuid.UUID              `json:"created_by"`
	CreatedAt   time.Time              `json:"created_at"`
	UpdatedAt   time.Time              `json:"updated_at"`
}

type CategoryFilterDTO struct {
	OwnerType models.OwnerType `form:"owner_type"`
	GroupID   string           `form:"group_id"`
	UserID    string           `form:"user_id"`
	Status    models.Status    `form:"status"`
	Search    string           `form:"search"`
	Page      int              `form:"page,default=1"`
	Limit     int              `form:"limit,default=10"`
}

type PaginatedCategoryResponseDTO struct {
	Items []CategoryResponseDTO `json:"items"`
	Total int64                 `json:"total"`
	Page  int                   `json:"page"`
	Limit int                   `json:"limit"`
}

type CategoryRepository interface {
	Create(ctx context.Context, category *models.Category) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Category, error)
	GetAll(ctx context.Context, filter *CategoryFilterDTO, currentUserID uuid.UUID) ([]models.Category, int64, error)
	Update(ctx context.Context, category *models.Category) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type CategoryUsecase interface {
	CreateCategory(ctx context.Context, req *CreateCategoryRequestDTO, currentUserID uuid.UUID) (*CategoryResponseDTO, error)
	GetCategoryByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*CategoryResponseDTO, error)
	GetAllCategories(ctx context.Context, filter *CategoryFilterDTO, currentUserID uuid.UUID) (*PaginatedCategoryResponseDTO, error)
	UpdateCategory(ctx context.Context, id uuid.UUID, req *UpdateCategoryRequestDTO, currentUserID uuid.UUID) (*CategoryResponseDTO, error)
	DeleteCategory(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
}
