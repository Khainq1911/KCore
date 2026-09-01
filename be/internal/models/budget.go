package models

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Budget struct {
	ID             uuid.UUID   `gorm:"type:uuid;primaryKey"`
	Code           string      `gorm:"type:varchar(20);not null;uniqueIndex:idx_budget_user_code;uniqueIndex:idx_budget_group_code"`
	Name           string      `gorm:"type:varchar(50);not null"`
	Icon           string      `gorm:"type:varchar(20)"`
	OwnerType      OwnerType   `gorm:"type:varchar(20);not null;uniqueIndex:idx_budget_user_code,expression:NULLIF(owner_type\\,'group');uniqueIndex:idx_budget_group_code,expression:NULLIF(owner_type\\,'user')"`
	UserID         *uuid.UUID  `gorm:"type:uuid;uniqueIndex:idx_budget_user_code"`
	GroupID        *uuid.UUID  `gorm:"type:uuid;uniqueIndex:idx_budget_group_code"`
	Status         Status      `gorm:"type:varchar(20);not null;default:'active'"`
	Description    string      `gorm:"type:text"`
	AmountLimit    int64       `gorm:"type:bigint;not null"`
	Currency       string      `gorm:"type:varchar(3);not null;default:'VND'"`
	PeriodType     PeriodType  `gorm:"type:varchar(20);not null"`
	IsRecurring    bool        `gorm:"type:boolean;not null;default:false"`
	StartDate      time.Time   `gorm:"type:date;not null"`
	EndDate        time.Time   `gorm:"type:date;not null"`
	ScopeType      ScopeType   `gorm:"type:varchar(20);not null"`
	AlertEnabled   bool        `gorm:"type:boolean;not null;default:false"`
	AlertThreshold int16       `gorm:"type:smallint;not null;default:80"`
	DeletedAt      *time.Time  `gorm:"type:timestamp with time zone"`
	CreatedBy      uuid.UUID   `gorm:"type:uuid;not null"`
	CreatedAt      time.Time   `gorm:"autoCreateTime"`
	UpdatedAt      time.Time   `gorm:"autoUpdateTime"`

	User       *User      `gorm:"foreignKey:UserID"`
	Group      *Group     `gorm:"foreignKey:GroupID"`
	Creator    User       `gorm:"foreignKey:CreatedBy"`
	Categories []Category `gorm:"many2many:category_budgets;joinForeignKey:BudgetID;joinReferences:CategoryID"`
}

func (b *Budget) BeforeCreate(tx *gorm.DB) (err error) {
	if b.ID == uuid.Nil {
		b.ID = uuid.New()
	}
	return
}

type CategoryBudget struct {
	BudgetID   uuid.UUID `gorm:"type:uuid;primaryKey"`
	CategoryID uuid.UUID `gorm:"type:uuid;primaryKey"`
}
