package postgres

import (
	"context"
	"errors"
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

// DepositFunds atomically deducts from account balance, increments goal amount, and logs GoalTransaction & Transaction.
func (r *goalRepository) DepositFunds(ctx context.Context, goal *models.Goal, gt *models.GoalTransaction, account *models.Account, tx *models.Transaction) error {
	return r.db.WithContext(ctx).Transaction(func(dbTx *gorm.DB) error {
		// 1. Deduct from account balance atomically with balance check
		res := dbTx.Model(&models.Account{}).
			Where("id = ? AND current_balance >= ?", account.ID, gt.Amount).
			Update("current_balance", gorm.Expr("current_balance - ?", gt.Amount))
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return errors.New("insufficient account balance: deposit amount exceeds current balance")
		}

		// 2. Update goal current_amount and completed_at
		if err := dbTx.Model(goal).
			Select("CurrentAmount", "CompletedAt", "UpdatedAt").
			Updates(goal).Error; err != nil {
			return err
		}

		// 3. Create GoalTransaction ledger row
		if err := dbTx.Create(gt).Error; err != nil {
			return err
		}

		// 4. Create Transaction record
		if tx != nil {
			if err := dbTx.Create(tx).Error; err != nil {
				return err
			}
		}

		return nil
	})
}

// WithdrawFunds atomically updates goal amount, optionally restores account balance, and logs GoalTransaction & Transaction.
func (r *goalRepository) WithdrawFunds(ctx context.Context, goal *models.Goal, gt *models.GoalTransaction, account *models.Account, tx *models.Transaction) error {
	return r.db.WithContext(ctx).Transaction(func(dbTx *gorm.DB) error {
		// 1. If account is provided, add withdrawn amount to account balance
		if account != nil {
			if err := dbTx.Model(&models.Account{}).
				Where("id = ?", account.ID).
				Update("current_balance", gorm.Expr("current_balance + ?", gt.Amount)).Error; err != nil {
				return err
			}
		}

		// 2. Update goal current_amount
		if err := dbTx.Model(goal).
			Select("CurrentAmount", "CompletedAt", "UpdatedAt").
			Updates(goal).Error; err != nil {
			return err
		}

		// 3. Create GoalTransaction ledger row
		if err := dbTx.Create(gt).Error; err != nil {
			return err
		}

		// 4. Create Transaction record if provided
		if tx != nil {
			if err := dbTx.Create(tx).Error; err != nil {
				return err
			}
		}

		return nil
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
