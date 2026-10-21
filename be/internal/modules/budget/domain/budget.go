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
	{Code: "budget:view_transactions", Name: "View Budget Transactions", Path: "/api/v1/budgets/:id/transactions", Method: "GET"},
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
	Currency       string            `json:"currency"`
	PeriodType     models.PeriodType `json:"period_type" binding:"required"`
	IsRecurring    *bool             `json:"is_recurring"`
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
	Currency       string             `json:"currency"`
	PeriodType     *models.PeriodType `json:"period_type"`
	IsRecurring    *bool              `json:"is_recurring"`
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
	ID              uuid.UUID            `json:"id"`
	Code            string               `json:"code"`
	Name            string               `json:"name"`
	Icon            string               `json:"icon"`
	OwnerType       models.OwnerType     `json:"owner_type"`
	UserID          *uuid.UUID           `json:"user_id,omitempty"`
	GroupID         *uuid.UUID           `json:"group_id,omitempty"`
	Status          models.Status        `json:"status"`
	Description     string               `json:"description"`
	AmountLimit     int64                `json:"amount_limit"`
	Currency        string               `json:"currency"`
	PeriodType      models.PeriodType    `json:"period_type"`
	IsRecurring     bool                 `json:"is_recurring"`
	StartDate       string               `json:"start_date"`
	EndDate         string               `json:"end_date"`
	ScopeType       models.ScopeType     `json:"scope_type"`
	AlertEnabled    bool                 `json:"alert_enabled"`
	AlertThreshold  int16                `json:"alert_threshold"`
	Categories      []CategorySummaryDTO `json:"categories"`
	CreatedBy       uuid.UUID            `json:"created_by"`
	CreatorName     string               `json:"creator_name,omitempty"`
	CreatedAt       time.Time            `json:"created_at"`
	UpdatedAt       time.Time            `json:"updated_at"`
	SpentAmount     int64                `json:"spent_amount"`
	SpentPercentage float64              `json:"spent_percentage"`
	IsAlert         bool                 `json:"is_alert"`
	IsExceeded      bool                 `json:"is_exceeded"`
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

type BudgetTransactionsFilterDTO struct {
	Search     string                   `form:"search"`
	Type       models.TransactionType   `form:"type"`
	Status     models.TransactionStatus `form:"status"`
	CategoryID string                   `form:"category_id"`
	StartDate  string                   `form:"start_date"`
	EndDate    string                   `form:"end_date"`
	Page       int                      `form:"page,default=1"`
	Limit      int                      `form:"limit,default=10"`
}

type BudgetTransactionItemDTO struct {
	ID              uuid.UUID                `json:"id"`
	Status          models.TransactionStatus `json:"status"`
	Description     string                   `json:"description"`
	Name            string                   `json:"name"`
	OwnerType       models.OwnerType         `json:"owner_type"`
	Code            string                   `json:"code"`
	UserID          *uuid.UUID               `json:"user_id,omitempty"`
	GroupID         *uuid.UUID               `json:"group_id,omitempty"`
	AccountID       *uuid.UUID               `json:"account_id,omitempty"`
	CardID          *uuid.UUID               `json:"card_id,omitempty"`
	Type            models.TransactionType   `json:"type"`
	CategoryID      *uuid.UUID               `json:"category_id,omitempty"`
	Category        *CategorySummaryDTO      `json:"category,omitempty"`
	Amount          int64                    `json:"amount"`
	Currency        string                   `json:"currency"`
	TransactionDate string                   `json:"transaction_date"`
	CreatedBy       uuid.UUID                `json:"created_by"`
	CreatedAt       time.Time                `json:"created_at"`
	UpdatedAt       time.Time                `json:"updated_at"`
}

type BudgetTransactionsSummaryDTO struct {
	Budget            BudgetResponseDTO          `json:"budget"`
	TotalSpent        int64                      `json:"total_spent"`
	AmountLimit       int64                      `json:"amount_limit"`
	RemainingAmount   int64                      `json:"remaining_amount"`
	SpentPercentage   float64                    `json:"spent_percentage"`
	IsAlert           bool                       `json:"is_alert"`
	IsExceeded        bool                       `json:"is_exceeded"`
	TotalTransactions int64                      `json:"total_transactions"`
	Items             []BudgetTransactionItemDTO `json:"items"`
	Page              int                        `json:"page"`
	Limit             int                        `json:"limit"`
	Total             int64                      `json:"total"`
}

type BudgetRepository interface {
	Create(ctx context.Context, budget *models.Budget, categoryIDs []uuid.UUID) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Budget, error)
	GetAll(ctx context.Context, filter *BudgetFilterDTO, currentUserID uuid.UUID) ([]models.Budget, int64, error)
	Update(ctx context.Context, budget *models.Budget, categoryIDs *[]uuid.UUID) error
	Delete(ctx context.Context, id uuid.UUID) error
	GetBudgetTransactions(ctx context.Context, budget *models.Budget, filter *BudgetTransactionsFilterDTO) ([]models.Transaction, int64, int64, error)
	GetBudgetSpent(ctx context.Context, budget *models.Budget) (int64, error)
}

type BudgetUsecase interface {
	CreateBudget(ctx context.Context, req *CreateBudgetRequestDTO, currentUserID uuid.UUID) (*BudgetResponseDTO, error)
	GetBudgetByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*BudgetResponseDTO, error)
	GetAllBudgets(ctx context.Context, filter *BudgetFilterDTO, currentUserID uuid.UUID) (*PaginatedBudgetResponseDTO, error)
	UpdateBudget(ctx context.Context, id uuid.UUID, req *UpdateBudgetRequestDTO, currentUserID uuid.UUID) (*BudgetResponseDTO, error)
	DeleteBudget(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
	GetBudgetTransactions(ctx context.Context, id uuid.UUID, filter *BudgetTransactionsFilterDTO, currentUserID uuid.UUID) (*BudgetTransactionsSummaryDTO, error)
}
