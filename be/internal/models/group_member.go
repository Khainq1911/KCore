package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type GroupMember struct {
	ID        uuid.UUID         `gorm:"type:uuid;primaryKey"`
	GroupID   uuid.UUID         `gorm:"type:uuid;not null;uniqueIndex:idx_group_user"`
	UserID    uuid.UUID         `gorm:"type:uuid;not null;uniqueIndex:idx_group_user"`
	Role      GroupRole         `gorm:"type:varchar(20);not null;default:'member'"`
	Status    GroupMemberStatus `gorm:"type:varchar(20);not null;default:'active'"`
	JoinedAt  *time.Time        `gorm:"type:timestamp"`
	CreatedAt time.Time         `gorm:"autoCreateTime"`
	UpdatedAt time.Time         `gorm:"autoUpdateTime"`

	Group Group `gorm:"foreignKey:GroupID"`
	User  User  `gorm:"foreignKey:UserID"`
}

func (gm *GroupMember) BeforeCreate(tx *gorm.DB) (err error) {
	if gm.ID == uuid.Nil {
		gm.ID = uuid.New()
	}
	return
}
