package models

import (
	"github.com/google/uuid"
	"time"
)

type UserMFACredential struct {
	UserID              uuid.UUID `gorm:"type:uuid;primaryKey"`
	EncryptedSecret     string
	EnrollmentExpiresAt *time.Time
	ConfirmedAt         *time.Time
	LastUsedStep        int64
}
type MFAToken struct {
	ID         uuid.UUID `gorm:"type:uuid;primaryKey"`
	UserID     uuid.UUID `gorm:"type:uuid"`
	Purpose    string
	TokenHash  string
	ExpiresAt  *time.Time
	ConsumedAt *time.Time
	CreatedAt  time.Time
}
