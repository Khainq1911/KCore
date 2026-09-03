package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Group struct {
	ID          uuid.UUID  `gorm:"type:uuid;primaryKey"`
	Name        string     `gorm:"type:varchar(50);not null"`
	Code        string     `gorm:"type:varchar(20);not null;uniqueIndex"`
	Status      Status     `gorm:"type:varchar(20);not null;default:'active'"`
	Description string     `gorm:"type:text"`
	Balance     int64      `gorm:"type:bigint;not null;default:0"`
	DeletedAt   *time.Time `gorm:"type:timestamp with time zone"`
	CreatedBy   uuid.UUID  `gorm:"type:uuid;not null"`
	CreatedAt   time.Time  `gorm:"autoCreateTime"`
	UpdatedAt   time.Time  `gorm:"autoUpdateTime"`

	Creator User          `gorm:"foreignKey:CreatedBy"`
	Members []GroupMember `gorm:"foreignKey:GroupID"`

	TotalMembers    int    `gorm:"->"`
	CurrentUserRole string `gorm:"->"`
}

func (g *Group) BeforeCreate(tx *gorm.DB) (err error) {
	if g.ID == uuid.Nil {
		g.ID = uuid.New()
	}
	return
}
