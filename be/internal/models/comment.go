package models

import (
	"github.com/google/uuid"
	"gorm.io/gorm"
	"time"
)

type Comment struct {
	ID        uuid.UUID  `gorm:"type:uuid;primaryKey"`
	Comment   string     `gorm:"type:varchar(1000);not null"`
	Star      int16      `gorm:"type:smallint;not null"`
	CreatedBy uuid.UUID  `gorm:"type:uuid;not null"`
	CreatedAt time.Time  `gorm:"autoCreateTime"`
	UpdatedAt time.Time  `gorm:"autoUpdateTime"`
	User      User       `gorm:"foreignKey:CreatedBy"`
	Documents []Document `gorm:"foreignKey:OwnerID;references:ID"`
}

func (c *Comment) BeforeCreate(tx *gorm.DB) error {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return nil
}
