package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/budget/domain"
	"time"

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

	query := r.db.WithContext(ctx).Model(&models.Budget{}).
		Preload("Categories").
		Preload("Creator").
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
				"AmountLimit", "Currency", "PeriodType", "IsRecurring", "StartDate", "EndDate",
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
		return tx.Model(&models.Budget{}).Where("id = ?", id).Update("deleted_at", gorm.Expr("NOW()")).Error
	})
}

func (r *budgetRepository) GetBudgetTransactions(ctx context.Context, budget *models.Budget, filter *domain.BudgetTransactionsFilterDTO) ([]models.Transaction, int64, int64, error) {
	var transactions []models.Transaction
	var total int64
	var totalSpent int64

	baseQuery := r.db.WithContext(ctx).Model(&models.Transaction{}).Where("transactions.deleted_at IS NULL")

	// Filter by owner
	switch budget.OwnerType {
	case models.OwnerTypeUser:
		if budget.UserID != nil {
			baseQuery = baseQuery.Where("owner_type = ? AND user_id = ?", models.OwnerTypeUser, *budget.UserID)
		} else {
			baseQuery = baseQuery.Where("owner_type = ? AND user_id = ?", models.OwnerTypeUser, budget.CreatedBy)
		}
	case models.OwnerTypeGroup:
		if budget.GroupID != nil {
			baseQuery = baseQuery.Where("owner_type = ? AND group_id = ?", models.OwnerTypeGroup, *budget.GroupID)
		}
	}

	// Filter by scope categories if applicable
	if budget.ScopeType == models.ScopeTypeCategories {
		categoryIDs := make([]uuid.UUID, 0, len(budget.Categories))
		for _, cat := range budget.Categories {
			categoryIDs = append(categoryIDs, cat.ID)
		}
		if len(categoryIDs) > 0 {
			baseQuery = baseQuery.Where("category_id IN (?)", categoryIDs)
		} else {
			// No categories linked to this budget
			return []models.Transaction{}, 0, 0, nil
		}
	}

	baseQuery = baseQuery.Where("transaction_date >= ? AND transaction_date <= ?", budget.StartDate, budget.EndDate)

	// Calculate totalSpent: completed expense transactions only
	spentQuery := baseQuery.Session(&gorm.Session{}).Where("status = ? AND type = ?", models.TransactionStatusCompleted, models.TransactionTypeExpense)
	if err := spentQuery.Select("COALESCE(SUM(amount), 0)").Row().Scan(&totalSpent); err != nil {
		return nil, 0, 0, err
	}

	// Now build query for listing transactions with optional user filters
	listQuery := baseQuery.Session(&gorm.Session{}).Preload("Category")

	if filter != nil {
		if filter.Search != "" {
			searchPattern := "%" + filter.Search + "%"
			listQuery = listQuery.Where("name ILIKE ? OR code ILIKE ? OR description ILIKE ?", searchPattern, searchPattern, searchPattern)
		}

		if filter.Type != "" {
			listQuery = listQuery.Where("type = ?", filter.Type)
		}

		if filter.Status != "" {
			listQuery = listQuery.Where("status = ?", filter.Status)
		}

		if filter.CategoryID != "" {
			if catUUID, err := uuid.Parse(filter.CategoryID); err == nil {
				listQuery = listQuery.Where("category_id = ?", catUUID)
			}
		}

		if filter.StartDate != "" {
			if sDate, err := time.Parse("2006-01-02", filter.StartDate); err == nil {
				listQuery = listQuery.Where("transaction_date >= ?", sDate)
			}
		}

		if filter.EndDate != "" {
			if eDate, err := time.Parse("2006-01-02", filter.EndDate); err == nil {
				listQuery = listQuery.Where("transaction_date <= ?", eDate)
			}
		}
	}

	if err := listQuery.Count(&total).Error; err != nil {
		return nil, 0, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		listQuery = listQuery.Offset(offset).Limit(filter.Limit)
	}

	err := listQuery.Order("created_at DESC").Find(&transactions).Error
	return transactions, total, totalSpent, err
}

func (r *budgetRepository) GetBudgetSpent(ctx context.Context, budget *models.Budget) (int64, error) {
	query := r.db.WithContext(ctx).Model(&models.Transaction{}).
		Where("transactions.deleted_at IS NULL").
		Where("status = ? AND type = ?", models.TransactionStatusCompleted, models.TransactionTypeExpense).
		Where("transaction_date >= ? AND transaction_date <= ?", budget.StartDate, budget.EndDate)

	switch budget.OwnerType {
	case models.OwnerTypeUser:
		userID := budget.CreatedBy
		if budget.UserID != nil {
			userID = *budget.UserID
		}
		query = query.Where("owner_type = ? AND user_id = ?", models.OwnerTypeUser, userID)
	case models.OwnerTypeGroup:
		if budget.GroupID == nil {
			return 0, nil
		}
		query = query.Where("owner_type = ? AND group_id = ?", models.OwnerTypeGroup, *budget.GroupID)
	}

	if budget.ScopeType == models.ScopeTypeCategories {
		categoryIDs := make([]uuid.UUID, 0, len(budget.Categories))
		for _, category := range budget.Categories {
			categoryIDs = append(categoryIDs, category.ID)
		}
		if len(categoryIDs) == 0 {
			return 0, nil
		}
		query = query.Where("category_id IN (?)", categoryIDs)
	}

	var totalSpent int64
	err := query.Select("COALESCE(SUM(amount), 0)").Row().Scan(&totalSpent)
	return totalSpent, err
}
