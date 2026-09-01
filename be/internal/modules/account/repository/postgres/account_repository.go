package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/account/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type accountRepository struct {
	db *gorm.DB
}

func NewAccountRepository(db *gorm.DB) domain.AccountRepository {
	return &accountRepository{db: db}
}

func (r *accountRepository) Create(ctx context.Context, account *models.Account) error {
	return r.db.WithContext(ctx).Create(account).Error
}

func (r *accountRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Account, error) {
	var account models.Account
	err := r.db.WithContext(ctx).Preload("Institution").Where("id = ?", id).First(&account).Error
	if err != nil {
		return nil, err
	}
	return &account, nil
}

func (r *accountRepository) GetAll(ctx context.Context, filter *domain.AccountFilterDTO, currentUserID uuid.UUID) ([]models.Account, int64, error) {
	var accounts []models.Account
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Account{}).Where("user_id = ?", currentUserID)

	if filter != nil {
		if filter.InstitutionID != "" {
			if instUUID, err := uuid.Parse(filter.InstitutionID); err == nil {
				query = query.Where("institution_id = ?", instUUID)
			}
		}
		if filter.AccountType != "" {
			query = query.Where("account_type = ?", filter.AccountType)
		}
		if filter.IsActive != nil {
			query = query.Where("is_active = ?", *filter.IsActive)
		}
		if filter.Search != "" {
			searchPattern := "%" + filter.Search + "%"
			query = query.Where("account_name ILIKE ? OR account_number_mask ILIKE ?", searchPattern, searchPattern)
		}
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err := query.Preload("Institution").Order("created_at DESC").Find(&accounts).Error
	return accounts, total, err
}

func (r *accountRepository) Update(ctx context.Context, account *models.Account) error {
	return r.db.WithContext(ctx).Model(account).
		Select("InstitutionID", "AccountName", "AccountNumberMask", "AccountType", "Currency", "CurrentBalance", "IsActive", "UpdatedAt").
		Updates(account).Error
}

func (r *accountRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.Account{}, "id = ?", id).Error
}
