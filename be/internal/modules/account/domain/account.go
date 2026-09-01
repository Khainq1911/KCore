package domain

import (
	"context"
	"personal-life/internal/models"
	institutionDomain "personal-life/internal/modules/institution/domain"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "account:create", Name: "Create Account", Path: "/api/v1/accounts", Method: "POST"},
	{Code: "account:view_all", Name: "View All Accounts", Path: "/api/v1/accounts", Method: "GET"},
	{Code: "account:view_by_id", Name: "View Account By ID", Path: "/api/v1/accounts/:id", Method: "GET"},
	{Code: "account:update", Name: "Update Account", Path: "/api/v1/accounts/:id", Method: "PUT"},
	{Code: "account:delete", Name: "Delete Account", Path: "/api/v1/accounts/:id", Method: "DELETE"},
}

type CreateAccountRequestDTO struct {
	InstitutionID     *uuid.UUID         `json:"institution_id"`
	AccountName       string             `json:"account_name" binding:"required"`
	AccountNumberMask string             `json:"account_number_mask"`
	AccountType       models.AccountType `json:"account_type" binding:"required"`
	Currency          string             `json:"currency"`
	CurrentBalance    *int64             `json:"current_balance"`
	IsActive          *bool              `json:"is_active"`
}

type UpdateAccountRequestDTO struct {
	InstitutionID     *uuid.UUID          `json:"institution_id"`
	AccountName       string              `json:"account_name"`
	AccountNumberMask string              `json:"account_number_mask"`
	AccountType       *models.AccountType `json:"account_type"`
	Currency          string              `json:"currency"`
	CurrentBalance    *int64              `json:"current_balance"`
	IsActive          *bool               `json:"is_active"`
}

type AccountResponseDTO struct {
	ID                uuid.UUID                                 `json:"id"`
	UserID            uuid.UUID                                 `json:"user_id"`
	InstitutionID     *uuid.UUID                                `json:"institution_id,omitempty"`
	Institution       *institutionDomain.InstitutionResponseDTO `json:"institution,omitempty"`
	AccountName       string                                    `json:"account_name"`
	AccountNumberMask string                                    `json:"account_number_mask"`
	AccountType       models.AccountType                        `json:"account_type"`
	Currency          string                                    `json:"currency"`
	CurrentBalance    int64                                     `json:"current_balance"`
	IsActive          bool                                      `json:"is_active"`
	CreatedAt         time.Time                                 `json:"created_at"`
	UpdatedAt         time.Time                                 `json:"updated_at"`
}

type AccountFilterDTO struct {
	InstitutionID string             `form:"institution_id"`
	AccountType   models.AccountType `form:"account_type"`
	IsActive      *bool              `form:"is_active"`
	Search        string             `form:"search"`
	Page          int                `form:"page,default=1"`
	Limit         int                `form:"limit,default=10"`
}

type PaginatedAccountResponseDTO struct {
	Items []AccountResponseDTO `json:"items"`
	Total int64                `json:"total"`
	Page  int                  `json:"page"`
	Limit int                  `json:"limit"`
}

type AccountRepository interface {
	Create(ctx context.Context, account *models.Account) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Account, error)
	GetAll(ctx context.Context, filter *AccountFilterDTO, currentUserID uuid.UUID) ([]models.Account, int64, error)
	Update(ctx context.Context, account *models.Account) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type AccountUsecase interface {
	CreateAccount(ctx context.Context, req *CreateAccountRequestDTO, currentUserID uuid.UUID) (*AccountResponseDTO, error)
	GetAccountByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*AccountResponseDTO, error)
	GetAllAccounts(ctx context.Context, filter *AccountFilterDTO, currentUserID uuid.UUID) (*PaginatedAccountResponseDTO, error)
	UpdateAccount(ctx context.Context, id uuid.UUID, req *UpdateAccountRequestDTO, currentUserID uuid.UUID) (*AccountResponseDTO, error)
	DeleteAccount(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
}
