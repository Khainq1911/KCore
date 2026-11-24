package postgres

import (
	"context"
	"fmt"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"personal-life/internal/models"
	"personal-life/internal/modules/job/domain"
	"time"
)

type jobRepository struct{ db *gorm.DB }

func NewJobRepository(db *gorm.DB) domain.Repository { return &jobRepository{db: db} }

func (r *jobRepository) Create(ctx context.Context, j *models.Job) error {
	return r.db.WithContext(ctx).Create(j).Error
}

func (r *jobRepository) GetDueAlerts(ctx context.Context, now time.Time) ([]models.Job, error) {
	var jobs []models.Job
	err := r.db.WithContext(ctx).
		Preload("Creator").
		Where("alert_enable = ? AND alert_sent_at IS NULL", true).
		Where("status IN ?", []models.JobStatus{models.JobStatusPending, models.JobStatusInProgress}).
		Where("start_time > ? AND start_time - COALESCE(alert_before_minutes, 15) * INTERVAL '1 minute' <= ?", now, now).
		Order("start_time ASC").Find(&jobs).Error
	return jobs, err
}

func (r *jobRepository) MarkAlertSent(ctx context.Context, id uuid.UUID, sentAt time.Time) error {
	return r.db.WithContext(ctx).Model(&models.Job{}).
		Where("id = ? AND alert_sent_at IS NULL", id).
		Update("alert_sent_at", sentAt).Error
}
func (r *jobRepository) GetByID(ctx context.Context, id, userID uuid.UUID) (*models.Job, error) {
	var j models.Job
	err := r.db.WithContext(ctx).Where("id = ? AND created_by = ?", id, userID).First(&j).Error
	if err != nil {
		return nil, err
	}
	return &j, nil
}
func (r *jobRepository) GetAll(ctx context.Context, f *domain.JobFilter, userID uuid.UUID) ([]models.Job, int64, error) {
	var items []models.Job
	var total int64
	q := r.db.WithContext(ctx).Model(&models.Job{}).Where("created_by = ?", userID)
	if f != nil {
		if f.Status != "" {
			q = q.Where("status = ?", f.Status)
		}
		if f.Priority != "" {
			q = q.Where("priority = ?", f.Priority)
		}
		if f.Search != "" {
			p := "%" + f.Search + "%"
			q = q.Where("name ILIKE ? OR code ILIKE ? OR description ILIKE ?", p, p, p)
		}
	}
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if f != nil && f.Limit > 0 {
		q = q.Offset((f.Page - 1) * f.Limit).Limit(f.Limit)
	}
	err := q.Order("start_time ASC, created_at DESC").Find(&items).Error
	return items, total, err
}
func (r *jobRepository) Update(ctx context.Context, j *models.Job, userID uuid.UUID) error {
	return r.db.WithContext(ctx).Model(&models.Job{}).Where("id = ? AND created_by = ?", j.ID, userID).Select("Name", "Code", "Description", "Status", "Priority", "StartTime", "EndTime", "AlertEnable", "AlertBeforeMinutes", "AlertSentAt", "CompletedAt", "UpdatedAt").Updates(j).Error
}
func (r *jobRepository) Delete(ctx context.Context, id, userID uuid.UUID) error {
	result := r.db.WithContext(ctx).Where("id = ? AND created_by = ?", id, userID).Delete(&models.Job{})
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return nil
}

func (r *jobRepository) Import(ctx context.Context, jobs []models.Job, userID uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for i := range jobs {
			var count int64
			if err := tx.Model(&models.Job{}).Where("created_by = ? AND start_time < ? AND end_time > ?", userID, jobs[i].EndTime, jobs[i].StartTime).Count(&count).Error; err != nil {
				return err
			}
			if count > 0 {
				return fmt.Errorf("dòng %d: công việc bị trùng thời gian với công việc đã có", i+2)
			}
			if err := tx.Create(&jobs[i]).Error; err != nil {
				return fmt.Errorf("không thể thêm công việc dòng %d: %w", i+2, err)
			}
		}
		return nil
	})
}
