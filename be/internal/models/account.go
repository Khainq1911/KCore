package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Account struct {
	ID                uuid.UUID    `gorm:"type:uuid;primaryKey"`
	UserID            uuid.UUID    `gorm:"type:uuid;not null;index"`
	InstitutionID     *uuid.UUID   `gorm:"type:uuid;index"`
	AccountName       string       `gorm:"type:varchar(255);not null"`
	AccountNumberMask string       `gorm:"type:varchar(50)"`
	AccountType       AccountType  `gorm:"type:varchar(50);not null"`
	Currency          string       `gorm:"type:varchar(10);not null;default:'VND'"`
	CurrentBalance    int64        `gorm:"type:bigint;not null;default:0"`
	IsActive          bool         `gorm:"type:boolean;not null;default:true"`
	CreatedAt         time.Time    `gorm:"autoCreateTime"`
	UpdatedAt         time.Time    `gorm:"autoUpdateTime"`

	User        *User        `gorm:"foreignKey:UserID"`
	Institution *Institution `gorm:"foreignKey:InstitutionID"`
	Cards       []Card       `gorm:"foreignKey:AccountID"`
}

func (a *Account) BeforeCreate(tx *gorm.DB) (err error) {
	if a.ID == uuid.Nil {
		a.ID = uuid.New()
	}
	return
}
