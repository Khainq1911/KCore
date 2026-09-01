package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Category struct {
	ID          uuid.UUID       `gorm:"type:uuid;primaryKey"`
	OwnerType   OwnerType       `gorm:"type:varchar(20);not null;uniqueIndex:idx_owner_user_code,expression:NULLIF(owner_type\\,'group');uniqueIndex:idx_owner_group_code,expression:NULLIF(owner_type\\,'user')"`
	UserID      *uuid.UUID      `gorm:"type:uuid;uniqueIndex:idx_owner_user_code"`
	GroupID     *uuid.UUID      `gorm:"type:uuid;uniqueIndex:idx_owner_group_code"`
	Type        TransactionType `gorm:"type:varchar(20);not null"`
	Name        string          `gorm:"type:varchar(50);not null"`
	Code        string          `gorm:"type:varchar(20);not null;uniqueIndex:idx_owner_user_code;uniqueIndex:idx_owner_group_code"`
	Status      Status          `gorm:"type:varchar(20);not null;default:'active'"`
	Description string          `gorm:"type:text"`
	DeletedAt   *time.Time      `gorm:"type:timestamp with time zone"`
	CreatedBy   uuid.UUID       `gorm:"type:uuid;not null"`
	CreatedAt   time.Time       `gorm:"autoCreateTime"`
	UpdatedAt   time.Time       `gorm:"autoUpdateTime"`

	User    *User  `gorm:"foreignKey:UserID"`
	Group   *Group `gorm:"foreignKey:GroupID"`
	Creator User   `gorm:"foreignKey:CreatedBy"`
}

func (c *Category) BeforeCreate(tx *gorm.DB) (err error) {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return
}
