package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type User struct {
	MFAEnabled        bool       `json:"-"`
	MFAFailedAttempts int        `json:"-"`
	MFALockedUntil    *time.Time `json:"-"`
	ID                uuid.UUID  `gorm:"type:uuid;primaryKey"`
	Name              string     `gorm:"type:varchar(50);not null"`
	Phone             string     `gorm:"type:varchar(10)"`
	Email             string     `gorm:"type:varchar(50);not null;unique"`
	Password          string     `gorm:"type:text;not null"`
	Status            string     `gorm:"type:varchar(20);not null;default:'active'"`
	CreatedAt         time.Time  `gorm:"autoCreateTime"`
	UpdatedAt         time.Time  `gorm:"autoUpdateTime"`
	Roles             []Role     `gorm:"many2many:user_roles;"`
}

func (u *User) BeforeCreate(tx *gorm.DB) (err error) {
	if u.ID == uuid.Nil {
		u.ID = uuid.New()
	}
	return
}
