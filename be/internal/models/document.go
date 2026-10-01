package models

import (
	"github.com/google/uuid"
	"gorm.io/gorm"
	"time"
)

var TransactionReceiptDocumentTypeID = uuid.MustParse("00000000-0000-0000-0000-000000000001")
var CommentImageDocumentTypeID = uuid.MustParse("00000000-0000-0000-0000-000000000002")

type DocumentType struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey"`
	Status      Status    `gorm:"type:document_status;not null;default:'active'"`
	Description string    `gorm:"type:text"`
	Name        string    `gorm:"type:varchar(100);not null"`
	Code        string    `gorm:"type:varchar(50);not null;unique"`
	CreatedAt   time.Time `gorm:"autoCreateTime"`
	UpdatedAt   time.Time `gorm:"autoUpdateTime"`
}

func (d *DocumentType) BeforeCreate(tx *gorm.DB) error {
	if d.ID == uuid.Nil {
		d.ID = uuid.New()
	}
	return nil
}

type Document struct {
	ID             uuid.UUID    `gorm:"type:uuid;primaryKey"`
	OwnerID        uuid.UUID    `gorm:"type:uuid;not null"` // transaction ID for transaction attachments
	DocumentTypeID uuid.UUID    `gorm:"type:uuid;not null"`
	Status         Status       `gorm:"type:document_status;not null;default:'active'"`
	Description    string       `gorm:"type:text"`
	Name           string       `gorm:"type:varchar(255);not null"`
	Code           string       `gorm:"type:varchar(50);not null;unique"`
	BucketName     string       `gorm:"type:varchar(100);not null"`
	ObjectName     string       `gorm:"type:varchar(500);not null"`
	Link           string       `gorm:"type:varchar(500);not null"`
	FileSize       *int64       `gorm:"type:bigint"`
	CreatedAt      time.Time    `gorm:"autoCreateTime"`
	UpdatedAt      time.Time    `gorm:"autoUpdateTime"`
	DocumentType   DocumentType `gorm:"foreignKey:DocumentTypeID"`
}

func (d *Document) BeforeCreate(tx *gorm.DB) error {
	if d.ID == uuid.Nil {
		d.ID = uuid.New()
	}
	return nil
}
