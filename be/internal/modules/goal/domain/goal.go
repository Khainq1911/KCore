package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "goal:create", Name: "Create Goal", Path: "/api/v1/goals", Method: "POST"},
	{Code: "goal:view_all", Name: "View All Goals", Path: "/api/v1/goals", Method: "GET"},
	{Code: "goal:view_by_id", Name: "View Goal By ID", Path: "/api/v1/goals/:id", Method: "GET"},
	{Code: "goal:update", Name: "Update Goal", Path: "/api/v1/goals/:id", Method: "PUT"},
	{Code: "goal:delete", Name: "Delete Goal", Path: "/api/v1/goals/:id", Method: "DELETE"},
	{Code: "goal:deposit", Name: "Deposit to Goal", Path: "/api/v1/goals/:id/deposit", Method: "POST"},
	{Code: "goal:withdraw", Name: "Withdraw from Goal", Path: "/api/v1/goals/:id/withdraw", Method: "POST"},
	{Code: "goal:view_transactions", Name: "View Goal Transactions", Path: "/api/v1/goals/:id/transactions", Method: "GET"},
}

// ─── Goal DTOs ───────────────────────────────────────────────

type CreateGoalRequestDTO struct {
	OwnerType    models.OwnerType `json:"owner_type"`
	UserID       *uuid.UUID       `json:"user_id,omitempty"`
	GroupID      *uuid.UUID       `json:"group_id,omitempty"`
	Code         string           `json:"code" binding:"required"`
	Name         string           `json:"name" binding:"required"`
	Icon         string           `json:"icon"`
	Color        string           `json:"color"`
	Description  string           `json:"description"`
	TargetAmount int64            `json:"target_amount" binding:"required,min=1"`
	Currency     string           `json:"currency"`
	StartDate    string           `json:"start_date" binding:"required"`
	EndDate      string           `json:"end_date" binding:"required"`
}

type UpdateGoalRequestDTO struct {
	Name         string        `json:"name"`
	Icon         string        `json:"icon"`
	Color        string        `json:"color"`
	Status       models.Status `json:"status"`
	Description  string        `json:"description"`
	TargetAmount *int64        `json:"target_amount"`
	StartDate    string        `json:"start_date"`
	EndDate      string        `json:"end_date"`
}

type GoalResponseDTO struct {
	ID            uuid.UUID        `json:"id"`
	OwnerType     models.OwnerType `json:"owner_type"`
	UserID        *uuid.UUID       `json:"user_id,omitempty"`
	GroupID       *uuid.UUID       `json:"group_id,omitempty"`
	Code          string           `json:"code"`
	Name          string           `json:"name"`
	Icon          string           `json:"icon"`
	Color         string           `json:"color"`
	Status        models.Status    `json:"status"`
	Description   string           `json:"description"`
	TargetAmount  int64            `json:"target_amount"`
	CurrentAmount int64            `json:"current_amount"`
	Currency      string           `json:"currency"`
	StartDate     string           `json:"start_date"`
	EndDate       string           `json:"end_date"`
	CompletedAt   *time.Time       `json:"completed_at,omitempty"`
	CancelledAt   *time.Time       `json:"cancelled_at,omitempty"`
	CreatedBy     uuid.UUID        `json:"created_by"`
	CreatedAt     time.Time        `json:"created_at"`
	UpdatedAt     time.Time        `json:"updated_at"`
}

type GoalFilterDTO struct {
	OwnerType models.OwnerType `form:"owner_type"`
	GroupID   string           `form:"group_id"`
	UserID    string           `form:"user_id"`
	Status    models.Status    `form:"status"`
	Search    string           `form:"search"`
	Page      int              `form:"page,default=1"`
	Limit     int              `form:"limit,default=10"`
}

type PaginatedGoalResponseDTO struct {
	Items []GoalResponseDTO `json:"items"`
	Total int64             `json:"total"`
	Page  int               `json:"page"`
	Limit int               `json:"limit"`
}

// ─── Goal Transaction DTOs ───────────────────────────────────

type GoalFundRequestDTO struct {
	Amount    int64      `json:"amount" binding:"required,min=1"`
	AccountID *uuid.UUID `json:"account_id"`
	Note      string     `json:"note"`
	Date      string     `json:"date"` // YYYY-MM-DD, defaults to today
}

type GoalTransactionResponseDTO struct {
	ID              uuid.UUID                  `json:"id"`
	GoalID          uuid.UUID                  `json:"goal_id"`
	Type            models.GoalTransactionType `json:"type"`
	Amount          int64                      `json:"amount"`
	BalanceAfter    int64                      `json:"balance_after"`
	TransactionDate string                     `json:"transaction_date"`
	Note            string                     `json:"note"`
	CreatedBy       uuid.UUID                  `json:"created_by"`
	CreatedAt       time.Time                  `json:"created_at"`
}

type PaginatedGoalTransactionResponseDTO struct {
	Items []GoalTransactionResponseDTO `json:"items"`
	Total int64                        `json:"total"`
	Page  int                          `json:"page"`
	Limit int                          `json:"limit"`
}

type GoalTransactionFilterDTO struct {
	Page  int `form:"page,default=1"`
	Limit int `form:"limit,default=10"`
}

// ─── Repository & Usecase Interfaces ────────────────────────

type GoalRepository interface {
	Create(ctx context.Context, goal *models.Goal) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Goal, error)
	GetAll(ctx context.Context, filter *GoalFilterDTO, currentUserID uuid.UUID) ([]models.Goal, int64, error)
	Update(ctx context.Context, goal *models.Goal) error
	SoftDelete(ctx context.Context, id uuid.UUID) error
	AddFunds(ctx context.Context, goal *models.Goal, gt *models.GoalTransaction) error
	DepositFunds(ctx context.Context, goal *models.Goal, gt *models.GoalTransaction, account *models.Account, tx *models.Transaction) error
	WithdrawFunds(ctx context.Context, goal *models.Goal, gt *models.GoalTransaction, account *models.Account, tx *models.Transaction) error
	GetTransactions(ctx context.Context, goalID uuid.UUID, filter *GoalTransactionFilterDTO) ([]models.GoalTransaction, int64, error)
}

type GoalUsecase interface {
	CreateGoal(ctx context.Context, req *CreateGoalRequestDTO, currentUserID uuid.UUID) (*GoalResponseDTO, error)
	GetGoalByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*GoalResponseDTO, error)
	GetAllGoals(ctx context.Context, filter *GoalFilterDTO, currentUserID uuid.UUID) (*PaginatedGoalResponseDTO, error)
	UpdateGoal(ctx context.Context, id uuid.UUID, req *UpdateGoalRequestDTO, currentUserID uuid.UUID) (*GoalResponseDTO, error)
	DeleteGoal(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
	Deposit(ctx context.Context, id uuid.UUID, req *GoalFundRequestDTO, currentUserID uuid.UUID) (*GoalTransactionResponseDTO, error)
	Withdraw(ctx context.Context, id uuid.UUID, req *GoalFundRequestDTO, currentUserID uuid.UUID) (*GoalTransactionResponseDTO, error)
	GetGoalTransactions(ctx context.Context, id uuid.UUID, filter *GoalTransactionFilterDTO, currentUserID uuid.UUID) (*PaginatedGoalTransactionResponseDTO, error)
}
