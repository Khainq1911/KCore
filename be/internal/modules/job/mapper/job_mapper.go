package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/job/domain"
)

func ToResponse(j *models.Job) *domain.JobResponse {
	if j == nil {
		return nil
	}
	return &domain.JobResponse{ID: j.ID, Name: j.Name, Code: j.Code, Description: j.Description, Status: j.Status, Priority: j.Priority, StartTime: j.StartTime, EndTime: j.EndTime, AlertEnable: j.AlertEnable, AlertBeforeMinutes: j.AlertBeforeMinutes, CompletedAt: j.CompletedAt, CreatedBy: j.CreatedBy, CreatedAt: j.CreatedAt, UpdatedAt: j.UpdatedAt}
}

func ToResponseList(items []models.Job) []domain.JobResponse {
	result := make([]domain.JobResponse, 0, len(items))
	for i := range items {
		result = append(result, *ToResponse(&items[i]))
	}
	return result
}
