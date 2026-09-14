package domain

import (
	"context"
	"io"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "job:create", Name: "Create Job", Path: "/api/v1/jobs", Method: "POST"},
	{Code: "job:view_all", Name: "View Jobs", Path: "/api/v1/jobs", Method: "GET"},
	{Code: "job:view_by_id", Name: "View Job By ID", Path: "/api/v1/jobs/:id", Method: "GET"},
	{Code: "job:update", Name: "Update Job", Path: "/api/v1/jobs/:id", Method: "PUT"},
	{Code: "job:delete", Name: "Delete Job", Path: "/api/v1/jobs/:id", Method: "DELETE"},
	{Code: "job:template", Name: "Download Job Import Template", Path: "/api/v1/jobs/import/template", Method: "GET"},
	{Code: "job:import", Name: "Import Jobs", Path: "/api/v1/jobs/import", Method: "POST"},
}

type CreateJobRequest struct {
	Name               string             `json:"name" binding:"required,max=100"`
	Code               string             `json:"code" binding:"required,max=50"`
	Description        string             `json:"description"`
	Status             models.JobStatus   `json:"status"`
	Priority           models.JobPriority `json:"priority"`
	StartTime          time.Time          `json:"start_time" binding:"required"`
	EndTime            time.Time          `json:"end_time" binding:"required"`
	AlertEnable        *bool              `json:"alert_enable"`
	AlertBeforeMinutes *int               `json:"alert_before_minutes"`
}

type UpdateJobRequest struct {
	Name               string              `json:"name" binding:"omitempty,max=100"`
	Code               string              `json:"code" binding:"omitempty,max=50"`
	Description        string              `json:"description"`
	Status             *models.JobStatus   `json:"status"`
	Priority           *models.JobPriority `json:"priority"`
	StartTime          *time.Time          `json:"start_time"`
	EndTime            *time.Time          `json:"end_time"`
	AlertEnable        *bool               `json:"alert_enable"`
	AlertBeforeMinutes *int                `json:"alert_before_minutes"`
	CompletedAt        *time.Time          `json:"completed_at"`
}

type JobResponse struct {
	ID                 uuid.UUID          `json:"id"`
	Name               string             `json:"name"`
	Code               string             `json:"code"`
	Description        string             `json:"description"`
	Status             models.JobStatus   `json:"status"`
	Priority           models.JobPriority `json:"priority"`
	StartTime          time.Time          `json:"start_time"`
	EndTime            time.Time          `json:"end_time"`
	AlertEnable        bool               `json:"alert_enable"`
	AlertBeforeMinutes *int               `json:"alert_before_minutes,omitempty"`
	CompletedAt        *time.Time         `json:"completed_at,omitempty"`
	CreatedBy          uuid.UUID          `json:"created_by"`
	CreatedAt          time.Time          `json:"created_at"`
	UpdatedAt          time.Time          `json:"updated_at"`
}

type JobFilter struct {
	Status   models.JobStatus   `form:"status"`
	Priority models.JobPriority `form:"priority"`
	Search   string             `form:"search"`
	Page     int                `form:"page,default=1"`
	Limit    int                `form:"limit,default=10"`
}

type PageResponse struct {
	Items []JobResponse `json:"items"`
	Total int64         `json:"total"`
	Page  int           `json:"page"`
	Limit int           `json:"limit"`
}

type Repository interface {
	Create(context.Context, *models.Job) error
	GetByID(context.Context, uuid.UUID, uuid.UUID) (*models.Job, error)
	GetAll(context.Context, *JobFilter, uuid.UUID) ([]models.Job, int64, error)
	Update(context.Context, *models.Job, uuid.UUID) error
	Delete(context.Context, uuid.UUID, uuid.UUID) error
	Import(context.Context, []models.Job, uuid.UUID) error
	GetDueAlerts(context.Context, time.Time, time.Time) ([]models.Job, error)
	MarkAlertSent(context.Context, uuid.UUID, time.Time) error
}

type Usecase interface {
	Create(context.Context, *CreateJobRequest, uuid.UUID) (*JobResponse, error)
	GetByID(context.Context, uuid.UUID, uuid.UUID) (*JobResponse, error)
	GetAll(context.Context, *JobFilter, uuid.UUID) (*PageResponse, error)
	Update(context.Context, uuid.UUID, *UpdateJobRequest, uuid.UUID) (*JobResponse, error)
	Delete(context.Context, uuid.UUID, uuid.UUID) error
	ExportTemplate(context.Context, io.Writer) error
	Import(context.Context, io.Reader, uuid.UUID) (int, error)
}
