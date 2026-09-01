package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/goal/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type goalRepository struct {
	db *gorm.DB
}

func NewGoalRepository(db *gorm.DB) domain.GoalRepository {
	return &goalRepository{db: db}
}

func (r *goalRepository) Create(ctx context.Context, goal *models.Goal) error {
	return r.db.WithContext(ctx).Create(goal).Error
}

func (r *goalRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Goal, error) {
	var goal models.Goal
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&goal).Error
	if err != nil {
		return nil, err
	}
	return &goal, nil
}

func (r *goalRepository) GetAll(ctx context.Context, filter *domain.GoalFilterDTO, currentUserID uuid.UUID) ([]models.Goal, int64, error) {
	var goals []models.Goal
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Goal{}).Where("deleted_at IS NULL")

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

	err := query.Order("created_at DESC").Find(&goals).Error
	return goals, total, err
}

func (r *goalRepository) Update(ctx context.Context, goal *models.Goal) error {
	return r.db.WithContext(ctx).Model(goal).
		Select("Name", "Icon", "Color", "Status", "Description", "TargetAmount",
			"StartDate", "EndDate", "CompletedAt", "CancelledAt", "UpdatedBy", "UpdatedAt").
		Updates(goal).Error
}

func (r *goalRepository) SoftDelete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Model(&models.Goal{}).
		Where("id = ?", id).
		Update("deleted_at", gorm.Expr("NOW()")).Error
}

// AddFunds atomically updates current_amount and appends a GoalTransaction row.
// Both writes must succeed or the whole operation rolls back.
func (r *goalRepository) AddFunds(ctx context.Context, goal *models.Goal, gt *models.GoalTransaction) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Update current_amount on the goal
		if err := tx.Model(goal).
			Select("CurrentAmount", "CompletedAt", "UpdatedAt").
			Updates(goal).Error; err != nil {
			return err
		}
		// Persist the ledger row
		return tx.Create(gt).Error
	})
}

func (r *goalRepository) GetTransactions(ctx context.Context, goalID uuid.UUID, filter *domain.GoalTransactionFilterDTO) ([]models.GoalTransaction, int64, error) {
	var txs []models.GoalTransaction
	var total int64

	query := r.db.WithContext(ctx).Model(&models.GoalTransaction{}).Where("goal_id = ?", goalID)

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err := query.Order("transaction_date DESC, created_at DESC").Find(&txs).Error
	return txs, total, err
}
