package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type GoalTransaction struct {
	ID              uuid.UUID           `gorm:"type:uuid;primaryKey"`
	GoalID          uuid.UUID           `gorm:"type:uuid;not null;index"`
	Type            GoalTransactionType `gorm:"type:varchar(20);not null"`
	Amount          int64               `gorm:"type:bigint;not null"`
	BalanceAfter    int64               `gorm:"type:bigint;not null"`
	TransactionDate time.Time           `gorm:"type:date;not null"`
	Note            string              `gorm:"type:varchar(255)"`
	CreatedBy       uuid.UUID           `gorm:"type:uuid;not null"`
	CreatedAt       time.Time           `gorm:"autoCreateTime"`

	Goal    Goal `gorm:"foreignKey:GoalID"`
	Creator User `gorm:"foreignKey:CreatedBy"`
}

func (gt *GoalTransaction) BeforeCreate(tx *gorm.DB) (err error) {
	if gt.ID == uuid.Nil {
		gt.ID = uuid.New()
	}
	if gt.TransactionDate.IsZero() {
		gt.TransactionDate = time.Now()
	}
	return
}
