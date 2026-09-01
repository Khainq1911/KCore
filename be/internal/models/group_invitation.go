package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type GroupInvitation struct {
	ID            uuid.UUID        `gorm:"type:uuid;primaryKey"`
	GroupID       uuid.UUID        `gorm:"type:uuid;not null"`
	InvitedUserID uuid.UUID        `gorm:"type:uuid;not null"`
	InvitedBy     uuid.UUID        `gorm:"type:uuid;not null"`
	InvitedRole   GroupRole        `gorm:"type:varchar(20);not null;default:'member'"`
	Status        InvitationStatus `gorm:"type:varchar(20);not null;default:'pending'"`
	ExpiresAt     *time.Time       `gorm:"type:timestamp"`
	CreatedAt     time.Time        `gorm:"autoCreateTime"`
	UpdatedAt     time.Time        `gorm:"autoUpdateTime"`

	Group       Group `gorm:"foreignKey:GroupID"`
	InvitedUser User  `gorm:"foreignKey:InvitedUserID"`
	Inviter     User  `gorm:"foreignKey:InvitedBy"`
}

func (gi *GroupInvitation) BeforeCreate(tx *gorm.DB) (err error) {
	if gi.ID == uuid.Nil {
		gi.ID = uuid.New()
	}
	return
}
