package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "transaction:create", Name: "Create Transaction", Path: "/api/v1/transactions", Method: "POST"},
	{Code: "transaction:view_all", Name: "View All Transactions", Path: "/api/v1/transactions", Method: "GET"},
	{Code: "transaction:view_by_id", Name: "View Transaction By ID", Path: "/api/v1/transactions/:id", Method: "GET"},
	{Code: "transaction:update", Name: "Update Transaction", Path: "/api/v1/transactions/:id", Method: "PUT"},
	{Code: "transaction:delete", Name: "Delete Transaction", Path: "/api/v1/transactions/:id", Method: "DELETE"},
}

type CreateTransactionRequestDTO struct {
	OwnerType       models.OwnerType         `json:"owner_type"`
	UserID          *uuid.UUID               `json:"user_id,omitempty"`
	GroupID         *uuid.UUID               `json:"group_id,omitempty"`
	Name            string                   `json:"name" binding:"required"`
	Code            string                   `json:"code"`
	Status          models.TransactionStatus `json:"status"`
	Description     string                   `json:"description"`
	Type            models.TransactionType   `json:"type" binding:"required"`
	CategoryID      *uuid.UUID               `json:"category_id,omitempty"`
	AccountID       uuid.UUID                `json:"account_id" binding:"required"`
	CardID          *uuid.UUID               `json:"card_id,omitempty"`
	Amount          int64                    `json:"amount" binding:"required,gt=0"`
	Currency        string                   `json:"currency"`
	TransactionDate string                   `json:"transaction_date"` // YYYY-MM-DD, defaults to today
	Documents       []TransactionDocumentDTO `json:"documents,omitempty"`
}

type UpdateTransactionRequestDTO struct {
	Name            string                   `json:"name"`
	Status          models.TransactionStatus `json:"status"`
	Description     string                   `json:"description"`
	Type            models.TransactionType   `json:"type"`
	CategoryID      *uuid.UUID               `json:"category_id"`
	AccountID       *uuid.UUID               `json:"account_id"`
	CardID          *uuid.UUID               `json:"card_id"`
	Amount          *int64                   `json:"amount"`
	TransactionDate string                   `json:"transaction_date"`
	Documents       []TransactionDocumentDTO `json:"documents,omitempty"`
}

type TransactionDocumentDTO struct {
	ID          *uuid.UUID `json:"id,omitempty"`
	BucketName  string     `json:"bucket_name,omitempty"`
	ObjectName  string     `json:"object_name" binding:"required"`
	URL         string     `json:"url" binding:"required"`
	FileName    string     `json:"file_name" binding:"required"`
	Size        int64      `json:"size" binding:"gte=0"`
	ContentType string     `json:"content_type" binding:"required"`
}

type TransactionResponseDTO struct {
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
	CreatorName     string                   `json:"creator_name,omitempty"`
	CreatedAt       time.Time                `json:"created_at"`
	UpdatedAt       time.Time                `json:"updated_at"`
	Documents       []DocumentResponseDTO    `json:"documents,omitempty"`
}

type DocumentResponseDTO struct {
	ID          uuid.UUID `json:"id"`
	ObjectName  string    `json:"object_name"`
	URL         string    `json:"url"`
	FileName    string    `json:"file_name"`
	Size        *int64    `json:"size,omitempty"`
	ContentType string    `json:"content_type"`
}

type CategorySummaryDTO struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
	Code string    `json:"code"`
}

type TransactionFilterDTO struct {
	OwnerType  models.OwnerType         `form:"owner_type"`
	GroupID    string                   `form:"group_id"`
	UserID     string                   `form:"user_id"`
	AccountID  string                   `form:"account_id"`
	CategoryID string                   `form:"category_id"`
	Type       models.TransactionType   `form:"type"`
	Status     models.TransactionStatus `form:"status"`
	DateFrom   string                   `form:"date_from"` // filter by transaction_date
	DateTo     string                   `form:"date_to"`
	Search     string                   `form:"search"`
	Page       int                      `form:"page,default=1"`
	Limit      int                      `form:"limit,default=10"`
}

type PaginatedTransactionResponseDTO struct {
	Items []TransactionResponseDTO `json:"items"`
	Total int64                    `json:"total"`
	Page  int                      `json:"page"`
	Limit int                      `json:"limit"`
}

type TransactionRepository interface {
	Create(ctx context.Context, tx *models.Transaction, documents []models.Document) error
	ListDocuments(ctx context.Context, transactionID uuid.UUID) ([]models.Document, error)
	CreateDocuments(ctx context.Context, documents []models.Document) error
	DeleteDocuments(ctx context.Context, transactionID uuid.UUID, keepIDs []uuid.UUID) ([]models.Document, error)
	GetByID(ctx context.Context, id uuid.UUID) (*models.Transaction, error)
	GetAll(ctx context.Context, filter *TransactionFilterDTO, currentUserID uuid.UUID) ([]models.Transaction, int64, error)
	Update(ctx context.Context, tx *models.Transaction) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type TransactionUsecase interface {
	CreateTransaction(ctx context.Context, req *CreateTransactionRequestDTO, currentUserID uuid.UUID) (*TransactionResponseDTO, error)
	GetTransactionByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*TransactionResponseDTO, error)
	GetAllTransactions(ctx context.Context, filter *TransactionFilterDTO, currentUserID uuid.UUID) (*PaginatedTransactionResponseDTO, error)
	UpdateTransaction(ctx context.Context, id uuid.UUID, req *UpdateTransactionRequestDTO, currentUserID uuid.UUID) (*TransactionResponseDTO, error)
	DeleteTransaction(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error
}
