package domain

import (
	"context"
	"personal-life/internal/models"
	accountDomain "personal-life/internal/modules/account/domain"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "card:create", Name: "Create Card", Path: "/api/v1/cards", Method: "POST"},
	{Code: "card:view_all", Name: "View All Cards", Path: "/api/v1/cards", Method: "GET"},
	{Code: "card:view_by_id", Name: "View Card By ID", Path: "/api/v1/cards/:id", Method: "GET"},
	{Code: "card:update", Name: "Update Card", Path: "/api/v1/cards/:id", Method: "PUT"},
	{Code: "card:delete", Name: "Delete Card", Path: "/api/v1/cards/:id", Method: "DELETE"},
}

type CreateCardRequestDTO struct {
	AccountID      uuid.UUID          `json:"account_id" binding:"required"`
	CardType       models.CardType    `json:"card_type" binding:"required"`
	CardNetwork    models.CardNetwork `json:"card_network" binding:"required"`
	CardName       string             `json:"card_name" binding:"required"`
	Last4Digits    string             `json:"last_4_digits"`
	ExpiryMonth    *int               `json:"expiry_month"`
	ExpiryYear     *int               `json:"expiry_year"`
	CreditLimit    *int64             `json:"credit_limit"`
	StatementDate  *int               `json:"statement_date"`
	PaymentDueDate *int               `json:"payment_due_date"`
	IsActive       *bool              `json:"is_active"`
}

type UpdateCardRequestDTO struct {
	AccountID      *uuid.UUID          `json:"account_id"`
	CardType       *models.CardType    `json:"card_type"`
	CardNetwork    *models.CardNetwork `json:"card_network"`
	CardName       string              `json:"card_name"`
	Last4Digits    string              `json:"last_4_digits"`
	ExpiryMonth    *int                `json:"expiry_month"`
	ExpiryYear     *int                `json:"expiry_year"`
	CreditLimit    *int64              `json:"credit_limit"`
	StatementDate  *int                `json:"statement_date"`
	PaymentDueDate *int                `json:"payment_due_date"`
	IsActive       *bool               `json:"is_active"`
}

type CardResponseDTO struct {
	ID             uuid.UUID                         `json:"id"`
	AccountID      uuid.UUID                         `json:"account_id"`
	Account        *accountDomain.AccountResponseDTO `json:"account,omitempty"`
	CardType       models.CardType                   `json:"card_type"`
	CardNetwork    models.CardNetwork                `json:"card_network"`
	CardName       string                            `json:"card_name"`
	Last4Digits    string                            `json:"last_4_digits"`
	ExpiryMonth    *int                              `json:"expiry_month"`
	ExpiryYear     *int                              `json:"expiry_year"`
	CreditLimit    int64                             `json:"credit_limit"`
	StatementDate  *int                              `json:"statement_date"`
	PaymentDueDate *int                              `json:"payment_due_date"`
	IsActive       bool                              `json:"is_active"`
	CreatedAt      time.Time                         `json:"created_at"`
	UpdatedAt      time.Time                         `json:"updated_at"`
}

type CardFilterDTO struct {
	AccountID   string             `form:"account_id"`
	CardType    models.CardType    `form:"card_type"`
	CardNetwork models.CardNetwork `form:"card_network"`
	IsActive    *bool              `form:"is_active"`
	Search      string             `form:"search"`
	Page        int                `form:"page,default=1"`
	Limit       int                `form:"limit,default=10"`
}

type PaginatedCardResponseDTO struct {
	Items []CardResponseDTO `json:"items"`
	Total int64             `json:"total"`
	Page  int               `json:"page"`
	Limit int               `json:"limit"`
}

type CardRepository interface {
	Create(ctx context.Context, card *models.Card) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Card, error)
	GetAll(ctx context.Context, filter *CardFilterDTO, currentUserID uuid.UUID) ([]models.Card, int64, error)
	Update(ctx context.Context, card *models.Card) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type CardUsecase interface {
	CreateCard(ctx context.Context, req *CreateCardRequestDTO, currentUserID uuid.UUID) (*CardResponseDTO, error)
	GetCardByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*CardResponseDTO, error)
	GetAllCards(ctx context.Context, filter *CardFilterDTO, currentUserID uuid.UUID) (*PaginatedCardResponseDTO, error)
	UpdateCard(ctx context.Context, id uuid.UUID, req *UpdateCardRequestDTO, currentUserID uuid.UUID) (*CardResponseDTO, error)
	DeleteCard(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
}
