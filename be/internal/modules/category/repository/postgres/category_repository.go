package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/category/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type categoryRepository struct {
	db *gorm.DB
}

func NewCategoryRepository(db *gorm.DB) domain.CategoryRepository {
	return &categoryRepository{db: db}
}

func (r *categoryRepository) Create(ctx context.Context, category *models.Category) error {
	return r.db.WithContext(ctx).Create(category).Error
}

func (r *categoryRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Category, error) {
	var category models.Category
	err := r.db.WithContext(ctx).Preload("Creator").Where("id = ?", id).First(&category).Error
	if err != nil {
		return nil, err
	}
	return &category, nil
}

func (r *categoryRepository) GetAll(ctx context.Context, filter *domain.CategoryFilterDTO, currentUserID uuid.UUID) ([]models.Category, int64, error) {
	var categories []models.Category
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Category{}).Preload("Creator").Where("deleted_at IS NULL")

	userGroupsSubquery := r.db.Model(&models.GroupMember{}).
		Select("group_id").
		Where("user_id = ? AND status = ?", currentUserID, models.GroupMemberStatusActive)

	if filter != nil {
		if filter.GroupID != "" {
			if groupUUID, err := uuid.Parse(filter.GroupID); err == nil {
				query = query.Where("group_id = ?", groupUUID)
			}
		} else if filter.OwnerType == models.OwnerTypeGroup {
			query = query.Where("owner_type = ? AND group_id IN (?)", models.OwnerTypeGroup, userGroupsSubquery)
		} else if filter.OwnerType == models.OwnerTypeUser {
			userID := currentUserID
			if filter.UserID != "" {
				if userUUID, err := uuid.Parse(filter.UserID); err == nil {
					userID = userUUID
				}
			}
			query = query.Where("owner_type = ? AND user_id = ?", models.OwnerTypeUser, userID)
		} else {
			query = query.Where("(owner_type = ? AND user_id = ?) OR (owner_type = ? AND group_id IN (?))",
				models.OwnerTypeUser, currentUserID, models.OwnerTypeGroup, userGroupsSubquery)
		}

		if filter.Status != "" {
			query = query.Where("status = ?", filter.Status)
		}
		if filter.Search != "" {
			searchPattern := "%" + filter.Search + "%"
			query = query.Where("name ILIKE ? OR code ILIKE ? OR description ILIKE ?", searchPattern, searchPattern, searchPattern)
		}
	} else {
		query = query.Where("(owner_type = ? AND user_id = ?) OR (owner_type = ? AND group_id IN (?))",
			models.OwnerTypeUser, currentUserID, models.OwnerTypeGroup, userGroupsSubquery)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err := query.Order("created_at DESC").Find(&categories).Error
	return categories, total, err
}

func (r *categoryRepository) Update(ctx context.Context, category *models.Category) error {
	return r.db.WithContext(ctx).Model(category).
		Select("Name", "Status", "Description", "UpdatedAt").
		Updates(category).Error
}

func (r *categoryRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Model(&models.Category{}).Where("id = ?", id).Update("deleted_at", gorm.Expr("NOW()")).Error
}
