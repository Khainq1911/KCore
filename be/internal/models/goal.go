package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Goal struct {
	ID            uuid.UUID  `gorm:"type:uuid;primaryKey"`
	OwnerType     OwnerType  `gorm:"type:varchar(20);not null"`
	UserID        *uuid.UUID `gorm:"type:uuid"`
	GroupID       *uuid.UUID `gorm:"type:uuid"`
	Code          string     `gorm:"type:varchar(20);not null"`
	Name          string     `gorm:"type:varchar(50);not null"`
	Icon          string     `gorm:"type:varchar(20)"`
	Color         string     `gorm:"type:varchar(20)"`
	Status        Status     `gorm:"type:varchar(20);not null;default:'active'"`
	Description   string     `gorm:"type:text"`
	TargetAmount  int64      `gorm:"type:bigint;not null"`
	CurrentAmount int64      `gorm:"type:bigint;not null;default:0"`
	Currency      string     `gorm:"type:varchar(3);not null;default:'VND'"`
	StartDate     time.Time  `gorm:"type:date;not null"`
	EndDate       time.Time  `gorm:"type:date;not null"`
	CompletedAt   *time.Time `gorm:"type:timestamp with time zone"`
	CancelledAt   *time.Time `gorm:"type:timestamp with time zone"`
	DeletedAt     *time.Time `gorm:"type:timestamp with time zone"`
	CreatedBy     uuid.UUID  `gorm:"type:uuid;not null"`
	UpdatedBy     *uuid.UUID `gorm:"type:uuid"`
	CreatedAt     time.Time  `gorm:"autoCreateTime"`
	UpdatedAt     time.Time  `gorm:"autoUpdateTime"`

	User    *User  `gorm:"foreignKey:UserID"`
	Group   *Group `gorm:"foreignKey:GroupID"`
	Creator User   `gorm:"foreignKey:CreatedBy"`
}

func (g *Goal) BeforeCreate(tx *gorm.DB) (err error) {
	if g.ID == uuid.Nil {
		g.ID = uuid.New()
	}
	if g.Currency == "" {
		g.Currency = "VND"
	}
	return
}
