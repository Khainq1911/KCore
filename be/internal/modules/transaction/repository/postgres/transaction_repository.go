package postgres

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"personal-life/internal/modules/transaction/domain"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type transactionRepository struct {
	db *gorm.DB
}

func NewTransactionRepository(db *gorm.DB) domain.TransactionRepository {
	return &transactionRepository{db: db}
}

func (r *transactionRepository) Create(ctx context.Context, tx *models.Transaction, documents []models.Document) error {
	return r.db.WithContext(ctx).Transaction(func(dbTx *gorm.DB) error {
		if tx.AccountID == nil || *tx.AccountID == uuid.Nil {
			return errors.New("account_id is required")
		}

		var change int64
		switch tx.Type {
		case models.TransactionTypeIncome, models.TransactionTypeRefund:
			change = tx.Amount
		case models.TransactionTypeExpense, models.TransactionTypeTransfer, models.TransactionTypeGroupDeposit, models.TransactionTypeGoalDeposit, models.TransactionTypeAdjustment:
			change = -tx.Amount
		default:
			change = -tx.Amount
		}

		if change < 0 {
			res := dbTx.Model(&models.Account{}).
				Where("id = ? AND current_balance >= ?", *tx.AccountID, -change).
				Update("current_balance", gorm.Expr("current_balance + ?", change))
			if res.Error != nil {
				return res.Error
			}
			if res.RowsAffected == 0 {
				return errors.New("insufficient account balance: transaction amount exceeds current balance")
			}
		} else {
			if err := dbTx.Model(&models.Account{}).
				Where("id = ?", *tx.AccountID).
				Update("current_balance", gorm.Expr("current_balance + ?", change)).Error; err != nil {
				return err
			}
		}

		if tx.Type == models.TransactionTypeGroupDeposit && tx.GroupID != nil && *tx.GroupID != uuid.Nil {
			if err := dbTx.Model(&models.Group{}).
				Where("id = ?", *tx.GroupID).
				Update("balance", gorm.Expr("balance + ?", tx.Amount)).Error; err != nil {
				return err
			}
		}

		if err := dbTx.Create(tx).Error; err != nil {
			return err
		}
		if len(documents) > 0 {
			if err := dbTx.Create(&documents).Error; err != nil {
				return err
			}
		}

		return nil
	})
}

func (r *transactionRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Transaction, error) {
	var tx models.Transaction
	err := r.db.WithContext(ctx).
		Preload("Category").
		Preload("Account").
		Preload("Card").
		Preload("Creator").
		Preload("Documents").
		Where("id = ? AND deleted_at IS NULL", id).
		First(&tx).Error
	if err != nil {
		return nil, err
	}
	return &tx, nil
}

func (r *transactionRepository) ListDocuments(ctx context.Context, transactionID uuid.UUID) ([]models.Document, error) {
	var documents []models.Document
	err := r.db.WithContext(ctx).Where("owner_id = ?", transactionID).Find(&documents).Error
	return documents, err
}

func (r *transactionRepository) CreateDocuments(ctx context.Context, documents []models.Document) error {
	if len(documents) == 0 {
		return nil
	}
	return r.db.WithContext(ctx).Create(&documents).Error
}

func (r *transactionRepository) DeleteDocuments(ctx context.Context, transactionID uuid.UUID, keepIDs []uuid.UUID) ([]models.Document, error) {
	existing, err := r.ListDocuments(ctx, transactionID)
	if err != nil {
		return nil, err
	}
	keep := make(map[uuid.UUID]bool, len(keepIDs))
	for _, id := range keepIDs {
		keep[id] = true
	}
	removed := make([]models.Document, 0)
	for _, document := range existing {
		if !keep[document.ID] {
			removed = append(removed, document)
			if err := r.db.WithContext(ctx).Delete(&models.Document{}, "id = ?", document.ID).Error; err != nil {
				return nil, err
			}
		}
	}
	return removed, nil
}

func (r *transactionRepository) GetAll(ctx context.Context, filter *domain.TransactionFilterDTO, currentUserID uuid.UUID) ([]models.Transaction, int64, error) {
	var transactions []models.Transaction
	var total int64

	query := r.db.WithContext(ctx).Model(&models.Transaction{}).
		Preload("Category").
		Preload("Creator").
		Preload("Documents").
		Where("deleted_at IS NULL")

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

		if filter.AccountID != "" {
			if accountUUID, err := uuid.Parse(filter.AccountID); err == nil {
				query = query.Where("account_id = ?", accountUUID)
			}
		}

		if filter.CategoryID != "" {
			if categoryUUID, err := uuid.Parse(filter.CategoryID); err == nil {
				query = query.Where("category_id = ?", categoryUUID)
			}
		}

		if filter.Type != "" {
			query = query.Where("type = ?", filter.Type)
		}

		if filter.Status != "" {
			query = query.Where("status = ?", filter.Status)
		}

		// Filter by transaction_date (not created_at)
		if filter.DateFrom != "" {
			if d, err := time.Parse("2006-01-02", filter.DateFrom); err == nil {
				query = query.Where("transaction_date >= ?", d)
			}
		}
		if filter.DateTo != "" {
			if d, err := time.Parse("2006-01-02", filter.DateTo); err == nil {
				query = query.Where("transaction_date <= ?", d)
			}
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

	err := query.Order("transaction_date DESC, created_at DESC").Find(&transactions).Error
	return transactions, total, err
}

func (r *transactionRepository) Update(ctx context.Context, tx *models.Transaction) error {
	return r.db.WithContext(ctx).Model(tx).
		Select("Name", "Status", "Description", "Type", "CategoryID", "AccountID", "CardID", "Amount", "Currency", "TransactionDate", "UpdatedAt").
		Updates(tx).Error
}

func (r *transactionRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(dbTx *gorm.DB) error {
		var tx models.Transaction
		if err := dbTx.Where("id = ? AND deleted_at IS NULL", id).First(&tx).Error; err != nil {
			return err
		}
		if tx.AccountID == nil || *tx.AccountID == uuid.Nil {
			return errors.New("account_id is required")
		}

		// Reverse the balance change that was applied when the transaction was created.
		var reverseChange int64
		switch tx.Type {
		case models.TransactionTypeIncome, models.TransactionTypeRefund:
			reverseChange = -tx.Amount
		case models.TransactionTypeExpense, models.TransactionTypeTransfer, models.TransactionTypeGroupDeposit, models.TransactionTypeGoalDeposit, models.TransactionTypeAdjustment:
			reverseChange = tx.Amount
		default:
			reverseChange = tx.Amount
		}

		if err := dbTx.Model(&models.Account{}).
			Where("id = ?", *tx.AccountID).
			Update("current_balance", gorm.Expr("current_balance + ?", reverseChange)).Error; err != nil {
			return err
		}

		if tx.Type == models.TransactionTypeGroupDeposit && tx.GroupID != nil && *tx.GroupID != uuid.Nil {
			if err := dbTx.Model(&models.Group{}).
				Where("id = ?", *tx.GroupID).
				Update("balance", gorm.Expr("balance - ?", tx.Amount)).Error; err != nil {
				return err
			}
		}

		return dbTx.Model(&models.Transaction{}).
			Where("id = ? AND deleted_at IS NULL", id).
			Update("deleted_at", time.Now()).Error
	})
}

