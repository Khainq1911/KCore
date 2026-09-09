package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "document_type:create", Name: "Create Document Type", Path: "/api/v1/document-types", Method: "POST"}, {Code: "document_type:view_all", Name: "View Document Types", Path: "/api/v1/document-types", Method: "GET"}, {Code: "document_type:view_by_id", Name: "View Document Type", Path: "/api/v1/document-types/:id", Method: "GET"}, {Code: "document_type:update", Name: "Update Document Type", Path: "/api/v1/document-types/:id", Method: "PUT"}, {Code: "document_type:delete", Name: "Delete Document Type", Path: "/api/v1/document-types/:id", Method: "DELETE"},
	{Code: "document:create", Name: "Create Document", Path: "/api/v1/documents", Method: "POST"}, {Code: "document:view_all", Name: "View Documents", Path: "/api/v1/documents", Method: "GET"}, {Code: "document:view_by_id", Name: "View Document", Path: "/api/v1/documents/:id", Method: "GET"}, {Code: "document:update", Name: "Update Document", Path: "/api/v1/documents/:id", Method: "PUT"}, {Code: "document:delete", Name: "Delete Document", Path: "/api/v1/documents/:id", Method: "DELETE"},
}

type CreateDocumentTypeRequest struct {
	Name        string        `json:"name" binding:"required,max=100"`
	Code        string        `json:"code" binding:"required,max=50"`
	Status      models.Status `json:"status"`
	Description string        `json:"description"`
}
type UpdateDocumentTypeRequest struct {
	Name        string        `json:"name" binding:"omitempty,max=100"`
	Code        string        `json:"code" binding:"omitempty,max=50"`
	Status      models.Status `json:"status"`
	Description string        `json:"description"`
}
type DocumentTypeResponse struct {
	ID          uuid.UUID     `json:"id"`
	Status      models.Status `json:"status"`
	Description string        `json:"description"`
	Name        string        `json:"name"`
	Code        string        `json:"code"`
	CreatedAt   time.Time     `json:"created_at"`
	UpdatedAt   time.Time     `json:"updated_at"`
}
type CreateDocumentRequest struct {
	DocumentTypeID uuid.UUID     `json:"document_type_id" binding:"required"`
	Name           string        `json:"name" binding:"required,max=255"`
	Code           string        `json:"code" binding:"required,max=50"`
	Status         models.Status `json:"status"`
	Description    string        `json:"description"`
	BucketName     string        `json:"bucket_name" binding:"required,max=100"`
	ObjectName     string        `json:"object_name" binding:"required,max=500"`
	Link           string        `json:"link" binding:"required,max=500"`
	FileSize       *int64        `json:"file_size" binding:"omitempty,min=0"`
}
type UpdateDocumentRequest struct {
	DocumentTypeID *uuid.UUID    `json:"document_type_id"`
	Name           string        `json:"name" binding:"omitempty,max=255"`
	Code           string        `json:"code" binding:"omitempty,max=50"`
	Status         models.Status `json:"status"`
	Description    string        `json:"description"`
	BucketName     string        `json:"bucket_name" binding:"omitempty,max=100"`
	ObjectName     string        `json:"object_name" binding:"omitempty,max=500"`
	Link           string        `json:"link" binding:"omitempty,max=500"`
	FileSize       *int64        `json:"file_size" binding:"omitempty,min=0"`
}
type DocumentResponse struct {
	ID             uuid.UUID             `json:"id"`
	OwnerID        uuid.UUID             `json:"owner_id"`
	DocumentTypeID uuid.UUID             `json:"document_type_id"`
	DocumentType   *DocumentTypeResponse `json:"document_type,omitempty"`
	Status         models.Status         `json:"status"`
	Description    string                `json:"description"`
	Name           string                `json:"name"`
	Code           string                `json:"code"`
	BucketName     string                `json:"bucket_name"`
	ObjectName     string                `json:"object_name"`
	Link           string                `json:"link"`
	FileSize       *int64                `json:"file_size,omitempty"`
	CreatedAt      time.Time             `json:"created_at"`
	UpdatedAt      time.Time             `json:"updated_at"`
}
type DocumentTypeFilter struct {
	Status models.Status `form:"status"`
	Search string        `form:"search"`
	Page   int           `form:"page,default=1"`
	Limit  int           `form:"limit,default=10"`
}
type DocumentFilter struct {
	Status         models.Status `form:"status"`
	DocumentTypeID string        `form:"document_type_id"`
	Search         string        `form:"search"`
	Page           int           `form:"page,default=1"`
	Limit          int           `form:"limit,default=10"`
}
type PageResponse[T any] struct {
	Items []T   `json:"items"`
	Total int64 `json:"total"`
	Page  int   `json:"page"`
	Limit int   `json:"limit"`
}

type Repository interface {
	CreateType(context.Context, *models.DocumentType) error
	GetType(context.Context, uuid.UUID) (*models.DocumentType, error)
	ListTypes(context.Context, *DocumentTypeFilter) ([]models.DocumentType, int64, error)
	UpdateType(context.Context, *models.DocumentType) error
	DeleteType(context.Context, uuid.UUID) error
	Create(context.Context, *models.Document) error
	Get(context.Context, uuid.UUID, uuid.UUID) (*models.Document, error)
	List(context.Context, *DocumentFilter, uuid.UUID) ([]models.Document, int64, error)
	Update(context.Context, *models.Document) error
	Delete(context.Context, uuid.UUID, uuid.UUID) error
}
type Usecase interface {
	CreateType(context.Context, *CreateDocumentTypeRequest) (*DocumentTypeResponse, error)
	GetType(context.Context, uuid.UUID) (*DocumentTypeResponse, error)
	ListTypes(context.Context, *DocumentTypeFilter) (*PageResponse[DocumentTypeResponse], error)
	UpdateType(context.Context, uuid.UUID, *UpdateDocumentTypeRequest) (*DocumentTypeResponse, error)
	DeleteType(context.Context, uuid.UUID) error
	Create(context.Context, *CreateDocumentRequest, uuid.UUID) (*DocumentResponse, error)
	Get(context.Context, uuid.UUID, uuid.UUID) (*DocumentResponse, error)
	List(context.Context, *DocumentFilter, uuid.UUID) (*PageResponse[DocumentResponse], error)
	Update(context.Context, uuid.UUID, *UpdateDocumentRequest, uuid.UUID) (*DocumentResponse, error)
	Delete(context.Context, uuid.UUID, uuid.UUID) error
}
