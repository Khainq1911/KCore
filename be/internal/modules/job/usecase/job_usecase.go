package usecase

import (
	"context"
	"errors"
	"github.com/google/uuid"
	"personal-life/internal/models"
	"personal-life/internal/modules/job/domain"
	"personal-life/internal/modules/job/mapper"
	"time"
)

type jobUsecase struct{ repo domain.Repository }

func NewJobUsecase(repo domain.Repository) domain.Usecase { return &jobUsecase{repo: repo} }
func validate(s models.JobStatus, p models.JobPriority) error {
	if s != "" && s != models.JobStatusPending && s != models.JobStatusInProgress && s != models.JobStatusCompleted && s != models.JobStatusCancelled {
		return errors.New("invalid job status")
	}
	if p != "" && p != models.JobPriorityLow && p != models.JobPriorityMedium && p != models.JobPriorityHigh && p != models.JobPriorityUrgent {
		return errors.New("invalid job priority")
	}
	return nil
}
func (u *jobUsecase) Create(ctx context.Context, req *domain.CreateJobRequest, userID uuid.UUID) (*domain.JobResponse, error) {
	status := req.Status
	if status == "" {
		status = models.JobStatusPending
	}
	priority := req.Priority
	if priority == "" {
		priority = models.JobPriorityMedium
	}
	if err := validate(status, priority); err != nil {
		return nil, err
	}
	if !req.EndTime.After(req.StartTime) {
		return nil, errors.New("end_time must be after start_time")
	}
	if req.AlertBeforeMinutes != nil && *req.AlertBeforeMinutes < 0 {
		return nil, errors.New("alert_before_minutes must be non-negative")
	}
	alert := false
	if req.AlertEnable != nil {
		alert = *req.AlertEnable
	}
	var completedAt *time.Time
	if status == models.JobStatusCompleted {
		now := time.Now()
		completedAt = &now
	}
	j := &models.Job{Name: req.Name, Code: req.Code, Description: req.Description, Status: status, Priority: priority, StartTime: req.StartTime, EndTime: req.EndTime, AlertEnable: alert, AlertBeforeMinutes: req.AlertBeforeMinutes, CompletedAt: completedAt, CreatedBy: userID}
	if err := u.repo.Create(ctx, j); err != nil {
		return nil, err
	}
	return mapper.ToResponse(j), nil
}
func (u *jobUsecase) GetByID(ctx context.Context, id, userID uuid.UUID) (*domain.JobResponse, error) {
	j, e := u.repo.GetByID(ctx, id, userID)
	if e != nil {
		return nil, e
	}
	return mapper.ToResponse(j), nil
}
func (u *jobUsecase) GetAll(ctx context.Context, f *domain.JobFilter, userID uuid.UUID) (*domain.PageResponse, error) {
	items, total, e := u.repo.GetAll(ctx, f, userID)
	if e != nil {
		return nil, e
	}
	page, limit := 1, 10
	if f != nil {
		page = f.Page
		limit = f.Limit
	}
	return &domain.PageResponse{Items: mapper.ToResponseList(items), Total: total, Page: page, Limit: limit}, nil
}
func (u *jobUsecase) Update(ctx context.Context, id uuid.UUID, req *domain.UpdateJobRequest, userID uuid.UUID) (*domain.JobResponse, error) {
	j, e := u.repo.GetByID(ctx, id, userID)
	if e != nil {
		return nil, e
	}
	previousStatus := j.Status
	if req.Name != "" {
		j.Name = req.Name
	}
	if req.Code != "" {
		j.Code = req.Code
	}
	j.Description = req.Description
	if req.Status != nil {
		j.Status = *req.Status
		if j.Status == models.JobStatusCompleted && previousStatus != models.JobStatusCompleted {
			now := time.Now()
			j.CompletedAt = &now
		} else if j.Status != models.JobStatusCompleted && previousStatus == models.JobStatusCompleted {
			j.CompletedAt = nil
		}
	}
	if req.Priority != nil {
		j.Priority = *req.Priority
	}
	if req.StartTime != nil {
		j.StartTime = *req.StartTime
	}
	if req.EndTime != nil {
		j.EndTime = *req.EndTime
	}
	if req.AlertEnable != nil {
		j.AlertEnable = *req.AlertEnable
	}
	if req.AlertBeforeMinutes != nil {
		j.AlertBeforeMinutes = req.AlertBeforeMinutes
	}
	if req.CompletedAt != nil {
		j.CompletedAt = req.CompletedAt
	}
	if e = validate(j.Status, j.Priority); e != nil {
		return nil, e
	}
	if !j.EndTime.After(j.StartTime) {
		return nil, errors.New("end_time must be after start_time")
	}
	if j.AlertBeforeMinutes != nil && *j.AlertBeforeMinutes < 0 {
		return nil, errors.New("alert_before_minutes must be non-negative")
	}
	if e = u.repo.Update(ctx, j, userID); e != nil {
		return nil, e
	}
	return mapper.ToResponse(j), nil
}
func (u *jobUsecase) Delete(ctx context.Context, id, userID uuid.UUID) error {
	return u.repo.Delete(ctx, id, userID)
}
