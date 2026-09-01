package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Institution struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey"`
	Name      string    `gorm:"type:varchar(255);not null"`
	ShortName string    `gorm:"type:varchar(100)"`
	BankCode  string    `gorm:"type:varchar(50)"`
	LogoURL   string    `gorm:"type:varchar(500)"`
	Country   string    `gorm:"type:varchar(50)"`
	Website   string    `gorm:"type:varchar(500)"`
	IsActive  bool      `gorm:"type:boolean;not null;default:true"`
	CreatedAt time.Time `gorm:"autoCreateTime"`
	UpdatedAt time.Time `gorm:"autoUpdateTime"`
}

func (i *Institution) BeforeCreate(tx *gorm.DB) (err error) {
	if i.ID == uuid.Nil {
		i.ID = uuid.New()
	}
	return
}
