package models

import (
	"crypto/rand"
	"fmt"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Transaction struct {
	ID              uuid.UUID         `gorm:"type:uuid;primaryKey"`
	Status          TransactionStatus `gorm:"type:varchar(20);not null;default:'completed'"`
	Description     string            `gorm:"type:text"`
	Name            string            `gorm:"type:varchar(50);not null"`
	OwnerType       OwnerType         `gorm:"type:varchar(20);not null;uniqueIndex:idx_tx_owner_user_code,expression:NULLIF(owner_type\\,'group');uniqueIndex:idx_tx_owner_group_code,expression:NULLIF(owner_type\\,'user')"`
	Code            string            `gorm:"type:varchar(20);not null;uniqueIndex:idx_tx_owner_user_code;uniqueIndex:idx_tx_owner_group_code"`
	UserID          *uuid.UUID        `gorm:"type:uuid;uniqueIndex:idx_tx_owner_user_code"`
	GroupID         *uuid.UUID        `gorm:"type:uuid;uniqueIndex:idx_tx_owner_group_code"`
	AccountID       *uuid.UUID        `gorm:"type:uuid"`
	CardID          *uuid.UUID        `gorm:"type:uuid"`
	Type            TransactionType   `gorm:"type:varchar(20);not null"`
	CategoryID      *uuid.UUID        `gorm:"type:uuid"`
	Amount          int64             `gorm:"type:bigint;not null"`
	Currency        string            `gorm:"type:varchar(3);not null;default:'VND'"`
	TransactionDate time.Time         `gorm:"type:date;not null"`
	DeletedAt       *time.Time        `gorm:"type:timestamp with time zone"`
	CreatedBy       uuid.UUID         `gorm:"type:uuid;not null"`
	CreatedAt       time.Time         `gorm:"autoCreateTime"`
	UpdatedAt       time.Time         `gorm:"autoUpdateTime"`

	User      *User      `gorm:"foreignKey:UserID"`
	Group     *Group     `gorm:"foreignKey:GroupID"`
	Account   *Account   `gorm:"foreignKey:AccountID"`
	Card      *Card      `gorm:"foreignKey:CardID"`
	Category  *Category  `gorm:"foreignKey:CategoryID"`
	Creator   User       `gorm:"foreignKey:CreatedBy"`
	Documents []Document `gorm:"foreignKey:OwnerID;references:ID"`
}

func GenerateTransactionCode() string {
	b := make([]byte, 2)
	_, _ = rand.Read(b)
	return fmt.Sprintf("TX%s%X", time.Now().Format("060102150405"), b)
}

func (t *Transaction) BeforeCreate(tx *gorm.DB) (err error) {
	if t.ID == uuid.Nil {
		t.ID = uuid.New()
	}
	if t.Code == "" {
		t.Code = GenerateTransactionCode()
	}
	if t.TransactionDate.IsZero() {
		t.TransactionDate = time.Now()
	}
	if t.Status == "" {
		t.Status = TransactionStatusCompleted
	}
	return
}
