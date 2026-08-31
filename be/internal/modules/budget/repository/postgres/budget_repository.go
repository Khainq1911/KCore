package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/budget/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type budgetRepository struct {
	db *gorm.DB
}

func NewBudgetRepository(db *gorm.DB) domain.BudgetRepository {
	return &budgetRepository{db: db}
}

func (r *budgetRepository) Create(ctx context.Context, budget *models.Budget, categoryIDs []uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(budget).Error; err != nil {
			return err
		}

		if len(categoryIDs) > 0 {
			var categories []models.Category
			if err := tx.Where("id IN ?", categoryIDs).Find(&categories).Error; err != nil {
				return err
			}
			if err := tx.Model(budget).Association("Categories").Append(&categories); err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *budgetRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Budget, error) {
	var budget models.Budget
	err := r.db.WithContext(ctx).
		Preload("Categories").
		Preload("User").
		Preload("Group").
		Preload("Creator").
		Where("id = ?", id).
		First(&budget).Error
	if err != nil {
		return nil, err
	}
	return &budget, nil
}

func (r *budgetRepository) GetAll(ctx context.Context, filter *domain.BudgetFilterDTO, currentUserID uuid.UUID) ([]models.Budget, int64, error) {
	var budgets []models.Budget
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Budget{}).Preload("Categories")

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

		if filter.PeriodType != "" {
			query = query.Where("period_type = ?", filter.PeriodType)
		}

		if filter.ScopeType != "" {
			query = query.Where("scope_type = ?", filter.ScopeType)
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

	err := query.Order("created_at DESC").Find(&budgets).Error
	return budgets, total, err
}

func (r *budgetRepository) Update(ctx context.Context, budget *models.Budget, categoryIDs *[]uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(budget).
			Select(
				"Name", "Icon", "Status", "Description",
				"AmountLimit", "PeriodType", "StartDate", "EndDate",
				"ScopeType", "AlertEnabled", "AlertThreshold", "UpdatedAt",
			).
			Updates(budget).Error; err != nil {
			return err
		}

		if categoryIDs != nil {
			var categories []models.Category
			if len(*categoryIDs) > 0 {
				if err := tx.Where("id IN ?", *categoryIDs).Find(&categories).Error; err != nil {
					return err
				}
			}
			if err := tx.Model(budget).Association("Categories").Replace(&categories); err != nil {
				return err
			}
		}

		return nil
	})
}

func (r *budgetRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("budget_id = ?", id).Delete(&models.CategoryBudget{}).Error; err != nil {
			return err
		}
		return tx.Delete(&models.Budget{}, "id = ?", id).Error
	})
}
