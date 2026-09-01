package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/card/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type cardRepository struct {
	db *gorm.DB
}

func NewCardRepository(db *gorm.DB) domain.CardRepository {
	return &cardRepository{db: db}
}

func (r *cardRepository) Create(ctx context.Context, card *models.Card) error {
	return r.db.WithContext(ctx).Create(card).Error
}

func (r *cardRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Card, error) {
	var card models.Card
	err := r.db.WithContext(ctx).
		Preload("Account").
		Preload("Account.Institution").
		Where("id = ?", id).
		First(&card).Error
	if err != nil {
		return nil, err
	}
	return &card, nil
}

func (r *cardRepository) GetAll(ctx context.Context, filter *domain.CardFilterDTO, currentUserID uuid.UUID) ([]models.Card, int64, error) {
	var cards []models.Card
	var total int64

	query := r.db.WithContext(ctx).
		Model(&models.Card{}).
		Joins("JOIN accounts ON accounts.id = cards.account_id").
		Where("accounts.user_id = ?", currentUserID)

	if filter != nil {
		if filter.AccountID != "" {
			if accUUID, err := uuid.Parse(filter.AccountID); err == nil {
				query = query.Where("cards.account_id = ?", accUUID)
			}
		}
		if filter.CardType != "" {
			query = query.Where("cards.card_type = ?", filter.CardType)
		}
		if filter.CardNetwork != "" {
			query = query.Where("cards.card_network = ?", filter.CardNetwork)
		}
		if filter.IsActive != nil {
			query = query.Where("cards.is_active = ?", *filter.IsActive)
		}
		if filter.Search != "" {
			searchPattern := "%" + filter.Search + "%"
			query = query.Where("cards.card_name ILIKE ? OR cards.last_4_digits ILIKE ?", searchPattern, searchPattern)
		}
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err := query.Preload("Account").Preload("Account.Institution").Order("cards.created_at DESC").Find(&cards).Error
	return cards, total, err
}

func (r *cardRepository) Update(ctx context.Context, card *models.Card) error {
	return r.db.WithContext(ctx).Model(card).
		Select("AccountID", "CardType", "CardNetwork", "CardName", "Last4Digits", "ExpiryMonth", "ExpiryYear", "CreditLimit", "StatementDate", "PaymentDueDate", "IsActive", "UpdatedAt").
		Updates(card).Error
}

func (r *cardRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.Card{}, "id = ?", id).Error
}
