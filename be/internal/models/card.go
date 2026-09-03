package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Card struct {
	ID             uuid.UUID   `gorm:"type:uuid;primaryKey"`
	AccountID      uuid.UUID   `gorm:"type:uuid;not null;index"`
	CardType       CardType    `gorm:"type:varchar(50);not null"`
	CardNetwork    CardNetwork `gorm:"type:varchar(50);not null"`
	CardName       string      `gorm:"type:varchar(255);not null"`
	Last4Digits    string      `gorm:"column:last_4_digits;type:varchar(4)"`
	ExpiryMonth    *int        `gorm:"type:integer"`
	ExpiryYear     *int        `gorm:"type:integer"`
	CreditLimit    int64       `gorm:"type:bigint;default:0"`
	StatementDate  *int        `gorm:"type:integer"`
	PaymentDueDate *int        `gorm:"type:integer"`
	IsActive       bool        `gorm:"type:boolean;not null;default:true"`
	CreatedAt      time.Time   `gorm:"autoCreateTime"`
	UpdatedAt      time.Time   `gorm:"autoUpdateTime"`

	Account *Account `gorm:"foreignKey:AccountID"`
}

func (c *Card) BeforeCreate(tx *gorm.DB) (err error) {
	if c.ID == uuid.Nil {
		c.ID = uuid.New()
	}
	return
}
