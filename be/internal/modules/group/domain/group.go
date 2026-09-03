package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "group:create", Name: "Create Group", Path: "/api/v1/groups", Method: "POST"},
	{Code: "group:view_all", Name: "View All Groups", Path: "/api/v1/groups", Method: "GET"},
	{Code: "group:view_by_id", Name: "View Group By ID", Path: "/api/v1/groups/:id", Method: "GET"},
	{Code: "group:update", Name: "Update Group", Path: "/api/v1/groups/:id", Method: "PUT"},
	{Code: "group:delete", Name: "Delete Group", Path: "/api/v1/groups/:id", Method: "DELETE"},
	{Code: "group:deposit", Name: "Deposit to Group", Path: "/api/v1/groups/:id/deposit", Method: "POST"},
}

type CreateGroupRequestDTO struct {
	Name        string        `json:"name" binding:"required"`
	Code        string        `json:"code" binding:"required"`
	Status      models.Status `json:"status"`
	Description string        `json:"description"`
}

type UpdateGroupRequestDTO struct {
	Name        string        `json:"name"`
	Code        string        `json:"code"`
	Status      models.Status `json:"status"`
	Description string        `json:"description"`
}

type GroupDepositRequestDTO struct {
	AccountID uuid.UUID `json:"account_id" binding:"required"`
	Amount    int64     `json:"amount" binding:"required,min=1"`
	Date      string    `json:"date"` // YYYY-MM-DD, defaults to today
	Note      string    `json:"note"`
}

type GroupDepositResponseDTO struct {
	TransactionID   uuid.UUID `json:"transaction_id"`
	GroupID         uuid.UUID `json:"group_id"`
	GroupName       string    `json:"group_name"`
	AccountID       uuid.UUID `json:"account_id"`
	Amount          int64     `json:"amount"`
	GroupBalance    int64     `json:"group_balance"`
	TransactionDate string    `json:"transaction_date"`
	Note            string    `json:"note"`
}

type GroupResponseDTO struct {
	ID           uuid.UUID     `json:"id"`
	Name         string        `json:"name"`
	Code         string        `json:"code"`
	Status       models.Status `json:"status"`
	Description  string        `json:"description"`
	Balance      int64         `json:"balance"`
	CreatedBy    uuid.UUID     `json:"created_by"`
	CreatedAt    time.Time     `json:"created_at"`
	UpdatedAt    time.Time     `json:"updated_at"`
	TotalMembers int           `json:"total_members"`
	Role         string        `json:"role"`
}

type GroupFilterDTO struct {
	Name   string        `form:"name"`
	Status models.Status `form:"status"`
	UserID uuid.UUID     `form:"-"`
	Page   int           `form:"page,default=1"`
	Limit  int           `form:"limit,default=10"`
}

type PaginatedGroupResponseDTO struct {
	Items []GroupResponseDTO `json:"items"`
	Total int64              `json:"total"`
	Page  int                `json:"page"`
	Limit int                `json:"limit"`
}

type GroupRepository interface {
	Create(ctx context.Context, group *models.Group) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Group, error)
	GetAll(ctx context.Context, filter *GroupFilterDTO) ([]models.Group, int64, error)
	Update(ctx context.Context, group *models.Group) error
	Delete(ctx context.Context, id uuid.UUID) error
	DepositFunds(ctx context.Context, group *models.Group, account *models.Account, tx *models.Transaction) error
}

type GroupUsecase interface {
	CreateGroup(ctx context.Context, req *CreateGroupRequestDTO, userID uuid.UUID) (*GroupResponseDTO, error)
	GetGroupByID(ctx context.Context, id uuid.UUID) (*GroupResponseDTO, error)
	GetAllGroups(ctx context.Context, filter *GroupFilterDTO) (*PaginatedGroupResponseDTO, error)
	UpdateGroup(ctx context.Context, id uuid.UUID, req *UpdateGroupRequestDTO) (*GroupResponseDTO, error)
	DeleteGroup(ctx context.Context, id uuid.UUID) error
	Deposit(ctx context.Context, groupID uuid.UUID, req *GroupDepositRequestDTO, currentUserID uuid.UUID) (*GroupDepositResponseDTO, error)
}
