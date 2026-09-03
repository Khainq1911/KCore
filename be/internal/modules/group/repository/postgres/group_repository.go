package postgres

import (
	"context"
	"errors"
	"fmt"
	"personal-life/internal/models"
	"personal-life/internal/modules/group/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type groupRepository struct {
	db *gorm.DB
}

func NewGroupRepository(db *gorm.DB) domain.GroupRepository {
	return &groupRepository{db: db}
}

func (r *groupRepository) Create(ctx context.Context, group *models.Group) error {
	return r.db.WithContext(ctx).Create(group).Error
}

func (r *groupRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Group, error) {
	var group models.Group
	err := r.db.WithContext(ctx).Where("id = ?", id).First(&group).Error
	if err != nil {
		return nil, err
	}
	return &group, nil
}

func (r *groupRepository) GetAll(ctx context.Context, filter *domain.GroupFilterDTO) ([]models.Group, int64, error) {
	var groups []models.Group
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Group{}).
		Select(`groups.*, 
			(SELECT count(id) FROM group_members WHERE group_id = groups.id) as total_members,
			(SELECT role FROM group_members WHERE group_id = groups.id AND user_id = ?) as current_user_role`,
			filter.UserID).
		Where("groups.deleted_at IS NULL")

	if filter.UserID != uuid.Nil {
		query = query.Joins("JOIN group_members ON group_members.group_id = groups.id").
			Where("group_members.user_id = ?", filter.UserID)
	}
	fmt.Println(filter)

	if filter.Name != "" {
		query = query.Where("groups.name ILIKE ?", "%"+filter.Name+"%")
	}

	if filter.Status != "" {
		query = query.Where("groups.status = ?", filter.Status)
	}

	err := query.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	if filter.Page > 0 && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err = query.Find(&groups).Error
	return groups, total, err
}

func (r *groupRepository) Update(ctx context.Context, group *models.Group) error {
	return r.db.WithContext(ctx).Save(group).Error
}

func (r *groupRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Model(&models.Group{}).Where("id = ?", id).Update("deleted_at", gorm.Expr("NOW()")).Error
}

func (r *groupRepository) DepositFunds(ctx context.Context, group *models.Group, account *models.Account, tx *models.Transaction) error {
	return r.db.WithContext(ctx).Transaction(func(dbTx *gorm.DB) error {
		// 1. Deduct from account balance atomically with balance check
		res := dbTx.Model(&models.Account{}).
			Where("id = ? AND current_balance >= ?", account.ID, tx.Amount).
			Update("current_balance", gorm.Expr("current_balance - ?", tx.Amount))
		if res.Error != nil {
			return res.Error
		}
		if res.RowsAffected == 0 {
			return errors.New("insufficient account balance: deposit amount exceeds current balance")
		}

		// 2. Add to group balance
		if err := dbTx.Model(&models.Group{}).
			Where("id = ?", group.ID).
			Update("balance", gorm.Expr("balance + ?", tx.Amount)).Error; err != nil {
			return err
		}

		// 3. Create transaction record
		if err := dbTx.Create(tx).Error; err != nil {
			return err
		}

		return nil
	})
}

