package usecase

import (
	"context"
	"github.com/google/uuid"
	"personal-life/internal/models"
	"personal-life/internal/modules/job/domain"
	"testing"
	"time"
)

type reminderRepo struct {
	domain.Repository
	job models.Job
}

func (r *reminderRepo) GetByID(context.Context, uuid.UUID, uuid.UUID) (*models.Job, error) {
	return &r.job, nil
}
func (r *reminderRepo) Update(context.Context, *models.Job, uuid.UUID) error { return nil }

func TestChangingReminderRearmsAlert(t *testing.T) {
	for _, changed := range []bool{false, true} {
		before := 15
		next := 15
		if changed {
			next = 30
		}
		now := time.Now()
		repo := &reminderRepo{job: models.Job{StartTime: now.Add(time.Hour), EndTime: now.Add(2 * time.Hour), AlertBeforeMinutes: &before, AlertSentAt: &now}}
		_, err := NewJobUsecase(repo).Update(context.Background(), uuid.New(), &domain.UpdateJobRequest{AlertBeforeMinutes: &next}, uuid.New())
		if err != nil {
			t.Fatal(err)
		}
		if (repo.job.AlertSentAt == nil) != changed {
			t.Fatalf("changed=%v: incorrect sent state", changed)
		}
	}
}
