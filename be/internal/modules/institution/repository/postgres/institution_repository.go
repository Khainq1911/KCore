package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/institution/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type institutionRepository struct {
	db *gorm.DB
}

func NewInstitutionRepository(db *gorm.DB) domain.InstitutionRepository {
	return &institutionRepository{db: db}
}

func (r *institutionRepository) Create(ctx context.Context, institution *models.Institution) error {
	return r.db.WithContext(ctx).Create(institution).Error
}

func (r *institutionRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Institution, error) {
	var institution models.Institution
	err := r.db.WithContext(ctx).Where("id = ?", id).First(&institution).Error
	if err != nil {
		return nil, err
	}
	return &institution, nil
}

func (r *institutionRepository) GetAll(ctx context.Context, filter *domain.InstitutionFilterDTO) ([]models.Institution, int64, error) {
	var institutions []models.Institution
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Institution{})

	if filter != nil {
		if filter.Search != "" {
			searchPattern := "%" + filter.Search + "%"
			query = query.Where("name ILIKE ? OR short_name ILIKE ? OR bank_code ILIKE ?", searchPattern, searchPattern, searchPattern)
		}
		if filter.Country != "" {
			query = query.Where("country = ?", filter.Country)
		}
		if filter.IsActive != nil {
			query = query.Where("is_active = ?", *filter.IsActive)
		}
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err := query.Order("name ASC, created_at DESC").Find(&institutions).Error
	return institutions, total, err
}

func (r *institutionRepository) Update(ctx context.Context, institution *models.Institution) error {
	return r.db.WithContext(ctx).Model(institution).
		Select("Name", "ShortName", "BankCode", "LogoURL", "Country", "Website", "IsActive", "UpdatedAt").
		Updates(institution).Error
}

func (r *institutionRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.Institution{}, "id = ?", id).Error
}
