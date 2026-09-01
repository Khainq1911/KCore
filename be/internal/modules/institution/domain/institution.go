package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "institution:create", Name: "Create Institution", Path: "/api/v1/institutions", Method: "POST"},
	{Code: "institution:view_all", Name: "View All Institutions", Path: "/api/v1/institutions", Method: "GET"},
	{Code: "institution:view_by_id", Name: "View Institution By ID", Path: "/api/v1/institutions/:id", Method: "GET"},
	{Code: "institution:update", Name: "Update Institution", Path: "/api/v1/institutions/:id", Method: "PUT"},
	{Code: "institution:delete", Name: "Delete Institution", Path: "/api/v1/institutions/:id", Method: "DELETE"},
}

type CreateInstitutionRequestDTO struct {
	Name      string `json:"name" binding:"required"`
	ShortName string `json:"short_name"`
	BankCode  string `json:"bank_code"`
	LogoURL   string `json:"logo_url"`
	Country   string `json:"country"`
	Website   string `json:"website"`
	IsActive  *bool  `json:"is_active"`
}

type UpdateInstitutionRequestDTO struct {
	Name      string `json:"name"`
	ShortName string `json:"short_name"`
	BankCode  string `json:"bank_code"`
	LogoURL   string `json:"logo_url"`
	Country   string `json:"country"`
	Website   string `json:"website"`
	IsActive  *bool  `json:"is_active"`
}

type InstitutionResponseDTO struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	ShortName string    `json:"short_name"`
	BankCode  string    `json:"bank_code"`
	LogoURL   string    `json:"logo_url"`
	Country   string    `json:"country"`
	Website   string    `json:"website"`
	IsActive  bool      `json:"is_active"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type InstitutionFilterDTO struct {
	Search   string `form:"search"`
	Country  string `form:"country"`
	IsActive *bool  `form:"is_active"`
	Page     int    `form:"page,default=1"`
	Limit    int    `form:"limit,default=10"`
}

type PaginatedInstitutionResponseDTO struct {
	Items []InstitutionResponseDTO `json:"items"`
	Total int64                    `json:"total"`
	Page  int                      `json:"page"`
	Limit int                      `json:"limit"`
}

type InstitutionRepository interface {
	Create(ctx context.Context, institution *models.Institution) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.Institution, error)
	GetAll(ctx context.Context, filter *InstitutionFilterDTO) ([]models.Institution, int64, error)
	Update(ctx context.Context, institution *models.Institution) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type InstitutionUsecase interface {
	CreateInstitution(ctx context.Context, req *CreateInstitutionRequestDTO) (*InstitutionResponseDTO, error)
	GetInstitutionByID(ctx context.Context, id uuid.UUID) (*InstitutionResponseDTO, error)
	GetAllInstitutions(ctx context.Context, filter *InstitutionFilterDTO) (*PaginatedInstitutionResponseDTO, error)
	UpdateInstitution(ctx context.Context, id uuid.UUID, req *UpdateInstitutionRequestDTO) (*InstitutionResponseDTO, error)
	DeleteInstitution(ctx context.Context, id uuid.UUID) error
}
