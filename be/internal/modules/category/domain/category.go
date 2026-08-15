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
	OwnerType   models.OwnerType `json:"owner_type"`
	UserID      *uuid.UUID       `json:"user_id,omitempty"`
	GroupID     *uuid.UUID       `json:"group_id,omitempty"`
	Name        string           `json:"name" binding:"required"`
	Code        string           `json:"code" binding:"required"`
	Status      models.Status    `json:"status"`
	Description string           `json:"description"`
	Type        string           `json:"type"`
}

type UpdateCategoryRequestDTO struct {
	Name        string        `json:"name"`
	Code        string        `json:"code"`
	Status      models.Status `json:"status"`
	Description string        `json:"description"`
	Type        string        `json:"type"`
}

type CategoryResponseDTO struct {
	ID          uuid.UUID        `json:"id"`
	OwnerType   models.OwnerType `json:"owner_type"`
	UserID      *uuid.UUID       `json:"user_id,omitempty"`
	GroupID     *uuid.UUID       `json:"group_id,omitempty"`
	Name        string           `json:"name"`
	Code        string           `json:"code"`
	Status      models.Status    `json:"status"`
	Description string           `json:"description"`
	Type        string           `json:"type"`
	CreatedBy   uuid.UUID        `json:"created_by"`
	CreatedAt   time.Time        `json:"created_at"`
	UpdatedAt   time.Time        `json:"updated_at"`
}

type CategoryRepository interface {
	Create(ctx context.Context, category *models.Category) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Category, error)
	GetAll(ctx context.Context) ([]models.Category, error)
	Update(ctx context.Context, category *models.Category) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type CategoryUsecase interface {
	CreateCategory(ctx context.Context, req *CreateCategoryRequestDTO, userID uuid.UUID) (*CategoryResponseDTO, error)
	GetCategoryByID(ctx context.Context, id uuid.UUID) (*CategoryResponseDTO, error)
	GetAllCategories(ctx context.Context) ([]CategoryResponseDTO, error)
	UpdateCategory(ctx context.Context, id uuid.UUID, req *UpdateCategoryRequestDTO) (*CategoryResponseDTO, error)
	DeleteCategory(ctx context.Context, id uuid.UUID) error
}
