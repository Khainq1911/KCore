package domain

import (
	"context"
	"github.com/google/uuid"
	"personal-life/internal/models"
	"time"
)

var ModulePermissions = []models.Permission{
	{Code: "comment:create", Name: "Create Comment", Path: "/api/v1/comments", Method: "POST"},
	{Code: "comment:view_all", Name: "View Comments", Path: "/api/v1/comments", Method: "GET"},
	{Code: "comment:update", Name: "Update Comment", Path: "/api/v1/comments/:id", Method: "PUT"},
	{Code: "comment:delete", Name: "Delete Comment", Path: "/api/v1/comments/:id", Method: "DELETE"},
}

type ImageInput struct {
	ID         uuid.UUID `json:"id"`
	Name       string    `json:"name"`
	Code       string    `json:"code"`
	BucketName string    `json:"bucket_name"`
	ObjectName string    `json:"object_name"`
	Link       string    `json:"link"`
	FileSize   *int64    `json:"file_size"`
}
type CreateRequest struct {
	Comment string       `json:"comment" binding:"required,max=1000"`
	Star    int16        `json:"star" binding:"required,min=1,max=5"`
	Images  []ImageInput `json:"images" binding:"max=10"`
}
type UpdateRequest struct {
	Comment string       `json:"comment" binding:"omitempty,max=1000"`
	Star    int16        `json:"star" binding:"omitempty,min=1,max=5"`
	Images  []ImageInput `json:"images" binding:"max=10"`
}
type ImageResponse struct {
	ID         uuid.UUID `json:"id"`
	Name       string    `json:"name"`
	Link       string    `json:"link"`
	ObjectName string    `json:"object_name"`
	FileSize   *int64    `json:"file_size,omitempty"`
}
type Response struct {
	CreatedByName string          `json:"created_by_name"`
	ID            uuid.UUID       `json:"id"`
	Comment       string          `json:"comment"`
	Star          int16           `json:"star"`
	CreatedBy     uuid.UUID       `json:"created_by"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`
	Images        []ImageResponse `json:"images"`
}
type PageResponse struct {
	Items       []Response `json:"items"`
	Total       int64      `json:"total"`
	Page        int        `json:"page"`
	Limit       int        `json:"limit"`
	AverageStar float64    `json:"average_star"`
}
type Filter struct {
	Page  int `form:"page,default=1"`
	Limit int `form:"limit,default=10"`
}

type Repository interface {
	Create(context.Context, *models.Comment) error
	AttachImages(context.Context, uuid.UUID, []ImageInput) error
	ReplaceImages(context.Context, uuid.UUID, []ImageInput) error
	Get(context.Context, uuid.UUID) (*models.Comment, error)
	GetOwned(context.Context, uuid.UUID, uuid.UUID) (*models.Comment, error)
	List(context.Context, *Filter) ([]models.Comment, int64, float64, error)
	Update(context.Context, *models.Comment) error
	Delete(context.Context, uuid.UUID, uuid.UUID) error
}
type Usecase interface {
	Create(context.Context, *CreateRequest, uuid.UUID) (*Response, error)
	List(context.Context, *Filter) (*PageResponse, error)
	Get(context.Context, uuid.UUID) (*Response, error)
	Update(context.Context, uuid.UUID, *UpdateRequest, uuid.UUID) (*Response, error)
	Delete(context.Context, uuid.UUID, uuid.UUID) error
}
