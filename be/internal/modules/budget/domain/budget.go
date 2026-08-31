package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "budget:create", Name: "Create Budget", Path: "/api/v1/budgets", Method: "POST"},
	{Code: "budget:view_all", Name: "View All Budgets", Path: "/api/v1/budgets", Method: "GET"},
	{Code: "budget:view_by_id", Name: "View Budget By ID", Path: "/api/v1/budgets/:id", Method: "GET"},
	{Code: "budget:update", Name: "Update Budget", Path: "/api/v1/budgets/:id", Method: "PUT"},
	{Code: "budget:delete", Name: "Delete Budget", Path: "/api/v1/budgets/:id", Method: "DELETE"},
}

type CreateBudgetRequestDTO struct {
	OwnerType      models.OwnerType  `json:"owner_type"`
	UserID         *uuid.UUID        `json:"user_id,omitempty"`
	GroupID        *uuid.UUID        `json:"group_id,omitempty"`
	Code           string            `json:"code" binding:"required"`
	Name           string            `json:"name" binding:"required"`
	Icon           string            `json:"icon"`
	Status         models.Status     `json:"status"`
	Description    string            `json:"description"`
	AmountLimit    int64             `json:"amount_limit" binding:"required"`
	PeriodType     models.PeriodType `json:"period_type" binding:"required"`
	StartDate      string            `json:"start_date" binding:"required"`
	EndDate        string            `json:"end_date" binding:"required"`
	ScopeType      models.ScopeType  `json:"scope_type" binding:"required"`
	AlertEnabled   *bool             `json:"alert_enabled"`
	AlertThreshold *int16            `json:"alert_threshold"`
	CategoryIDs    []uuid.UUID       `json:"category_ids"`
}

type UpdateBudgetRequestDTO struct {
	Name           string             `json:"name"`
	Icon           string             `json:"icon"`
	Status         models.Status      `json:"status"`
	Description    string             `json:"description"`
	AmountLimit    *int64             `json:"amount_limit"`
	PeriodType     *models.PeriodType `json:"period_type"`
	StartDate      string             `json:"start_date"`
	EndDate        string             `json:"end_date"`
	ScopeType      *models.ScopeType  `json:"scope_type"`
	AlertEnabled   *bool              `json:"alert_enabled"`
	AlertThreshold *int16             `json:"alert_threshold"`
	CategoryIDs    *[]uuid.UUID       `json:"category_ids"`
}

type CategorySummaryDTO struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
	Code string    `json:"code"`
}

type BudgetResponseDTO struct {
	ID             uuid.UUID            `json:"id"`
	Code           string               `json:"code"`
	Name           string               `json:"name"`
	Icon           string               `json:"icon"`
	OwnerType      models.OwnerType     `json:"owner_type"`
	UserID         *uuid.UUID           `json:"user_id,omitempty"`
	GroupID        *uuid.UUID           `json:"group_id,omitempty"`
	Status         models.Status        `json:"status"`
	Description    string               `json:"description"`
	AmountLimit    int64                `json:"amount_limit"`
	PeriodType     models.PeriodType    `json:"period_type"`
	StartDate      string               `json:"start_date"`
	EndDate        string               `json:"end_date"`
	ScopeType      models.ScopeType     `json:"scope_type"`
	AlertEnabled   bool                 `json:"alert_enabled"`
	AlertThreshold int16                `json:"alert_threshold"`
	Categories     []CategorySummaryDTO `json:"categories"`
	CreatedBy      uuid.UUID            `json:"created_by"`
	CreatedAt      time.Time            `json:"created_at"`
	UpdatedAt      time.Time            `json:"updated_at"`
}

type BudgetFilterDTO struct {
	OwnerType  models.OwnerType  `form:"owner_type"`
	GroupID    string            `form:"group_id"`
	UserID     string            `form:"user_id"`
	PeriodType models.PeriodType `form:"period_type"`
	ScopeType  models.ScopeType  `form:"scope_type"`
	Status     models.Status     `form:"status"`
	Search     string            `form:"search"`
	Page       int               `form:"page,default=1"`
	Limit      int               `form:"limit,default=10"`
}

type PaginatedBudgetResponseDTO struct {
	Items []BudgetResponseDTO `json:"items"`
	Total int64               `json:"total"`
	Page  int                 `json:"page"`
	Limit int                 `json:"limit"`
}

type BudgetRepository interface {
	Create(ctx context.Context, budget *models.Budget, categoryIDs []uuid.UUID) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Budget, error)
	GetAll(ctx context.Context, filter *BudgetFilterDTO, currentUserID uuid.UUID) ([]models.Budget, int64, error)
	Update(ctx context.Context, budget *models.Budget, categoryIDs *[]uuid.UUID) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type BudgetUsecase interface {
	CreateBudget(ctx context.Context, req *CreateBudgetRequestDTO, currentUserID uuid.UUID) (*BudgetResponseDTO, error)
	GetBudgetByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*BudgetResponseDTO, error)
	GetAllBudgets(ctx context.Context, filter *BudgetFilterDTO, currentUserID uuid.UUID) (*PaginatedBudgetResponseDTO, error)
	UpdateBudget(ctx context.Context, id uuid.UUID, req *UpdateBudgetRequestDTO, currentUserID uuid.UUID) (*BudgetResponseDTO, error)
	DeleteBudget(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
}
