package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type JobStatus string

const (
	JobStatusPending    JobStatus = "pending"
	JobStatusInProgress JobStatus = "in_progress"
	JobStatusCompleted  JobStatus = "completed"
	JobStatusCancelled  JobStatus = "cancelled"
)

type JobPriority string

const (
	JobPriorityLow    JobPriority = "low"
	JobPriorityMedium JobPriority = "medium"
	JobPriorityHigh   JobPriority = "high"
	JobPriorityUrgent JobPriority = "urgent"
)

type Job struct {
	ID                 uuid.UUID   `gorm:"type:uuid;primaryKey"`
	Name               string      `gorm:"type:varchar(100);not null"`
	Code               string      `gorm:"type:varchar(50);not null;uniqueIndex"`
	Description        string      `gorm:"type:text"`
	Status             JobStatus   `gorm:"type:varchar(20);not null;default:'pending'"`
	Priority           JobPriority `gorm:"type:varchar(20);not null;default:'medium'"`
	StartTime          time.Time   `gorm:"type:timestamp with time zone;not null"`
	EndTime            time.Time   `gorm:"type:timestamp with time zone;not null"`
	AlertEnable        bool        `gorm:"type:boolean;not null;default:false"`
	AlertBeforeMinutes *int        `gorm:"type:integer"`
	AlertSentAt        *time.Time  `gorm:"type:timestamp with time zone"`
	CompletedAt        *time.Time  `gorm:"type:timestamp with time zone"`
	CreatedBy          uuid.UUID   `gorm:"type:uuid;not null"`
	CreatedAt          time.Time   `gorm:"autoCreateTime"`
	UpdatedAt          time.Time   `gorm:"autoUpdateTime"`
	Creator            User        `gorm:"foreignKey:CreatedBy"`
}

func (j *Job) BeforeCreate(tx *gorm.DB) error {
	if j.ID == uuid.Nil {
		j.ID = uuid.New()
	}
	return nil
}
