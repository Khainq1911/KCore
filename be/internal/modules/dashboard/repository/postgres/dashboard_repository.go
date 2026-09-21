package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/dashboard/domain"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type dashboardRepository struct{ db *gorm.DB }

func NewDashboardRepository(db *gorm.DB) domain.Repository {
	return &dashboardRepository{db: db}
}

type periodTotals struct {
	Income  int64 `gorm:"column:income"`
	Expense int64 `gorm:"column:expense"`
}

type trendTotals struct {
	Bucket  time.Time `gorm:"column:bucket"`
	Income  int64     `gorm:"column:income"`
	Expense int64     `gorm:"column:expense"`
}

func transactionScope(db *gorm.DB, userID uuid.UUID, from, to time.Time) *gorm.DB {
	return db.Model(&models.Transaction{}).
		Where("deleted_at IS NULL AND owner_type = ? AND user_id = ?", models.OwnerTypeUser, userID).
		Where("status = ? AND transaction_date >= ? AND transaction_date <= ?", models.TransactionStatusCompleted, from, to)
}

func (r *dashboardRepository) totals(ctx context.Context, userID uuid.UUID, from, to time.Time) (periodTotals, error) {
	var result periodTotals
	query := transactionScope(r.db.WithContext(ctx), userID, from, to).
		Select("COALESCE(SUM(CASE WHEN type IN (?) THEN amount ELSE 0 END), 0) AS income, COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE 0 END), 0) AS expense", []models.TransactionType{models.TransactionTypeIncome, models.TransactionTypeRefund}, models.TransactionTypeExpense)
	err := query.Scan(&result).Error
	return result, err
}

func (r *dashboardRepository) GetDashboard(ctx context.Context, filter *domain.DashboardFilter, userID uuid.UUID) (*domain.DashboardData, error) {
	from, to := filter.DateFrom, filter.DateTo
	previousTo := from.AddDate(0, 0, -1)
	previousFrom := previousTo.AddDate(0, 0, -int(to.Sub(from).Hours()/24))

	current, err := r.totals(ctx, userID, from, to)
	if err != nil {
		return nil, err
	}
	previous, err := r.totals(ctx, userID, previousFrom, previousTo)
	if err != nil {
		return nil, err
	}

	change := func(current, previous int64) float64 {
		if previous == 0 {
			return 0
		}
		return (float64(current-previous) / float64(previous)) * 100
	}

	data := &domain.DashboardData{
		Period: domain.DashboardPeriod{From: from.Format("2006-01-02"), To: to.Format("2006-01-02")},
		Summary: domain.DashboardSummary{
			Income: current.Income, Expense: current.Expense, Balance: current.Income - current.Expense,
			IncomeChangePercent: change(current.Income, previous.Income), ExpenseChangePercent: change(current.Expense, previous.Expense),
		},
		SpendingTrend:      make([]domain.SpendingTrendItem, 0),
		BudgetOverview:     make([]domain.BudgetOverviewItem, 0),
		RecentTransactions: make([]models.Transaction, 0),
		UpcomingJobs:       make([]models.Job, 0),
	}

	var trends []trendTotals
	if err := transactionScope(r.db.WithContext(ctx), userID, from, to).
		Select("DATE_TRUNC('week', transaction_date)::date AS bucket, COALESCE(SUM(CASE WHEN type IN (?) THEN amount ELSE 0 END), 0) AS income, COALESCE(SUM(CASE WHEN type = ? THEN amount ELSE 0 END), 0) AS expense", []models.TransactionType{models.TransactionTypeIncome, models.TransactionTypeRefund}, models.TransactionTypeExpense).
		Group("DATE_TRUNC('week', transaction_date)").Order("bucket ASC").Scan(&trends).Error; err != nil {
		return nil, err
	}
	for _, item := range trends {
		weekEnd := item.Bucket.AddDate(0, 0, 6)
		if weekEnd.After(to) {
			weekEnd = to
		}
		data.SpendingTrend = append(data.SpendingTrend, domain.SpendingTrendItem{Label: "Tuần " + item.Bucket.Format("02/01"), From: item.Bucket.Format("2006-01-02"), To: weekEnd.Format("2006-01-02"), Income: item.Income, Expense: item.Expense})
	}

	var budgets []models.Budget
	if err := r.db.WithContext(ctx).Preload("Categories").
		Where("deleted_at IS NULL AND status = ? AND owner_type = ? AND user_id = ?", models.StatusActive, models.OwnerTypeUser, userID).
		Where("start_date <= ? AND end_date >= ?", to, from).Order("created_at DESC").Find(&budgets).Error; err != nil {
		return nil, err
	}
	for _, budget := range budgets {
		spentQuery := transactionScope(r.db.WithContext(ctx), userID, from, to).
			Where("type = ? AND transaction_date >= ? AND transaction_date <= ?", models.TransactionTypeExpense, budget.StartDate, budget.EndDate)
		if budget.ScopeType == models.ScopeTypeCategories {
			ids := make([]uuid.UUID, 0, len(budget.Categories))
			for _, category := range budget.Categories {
				ids = append(ids, category.ID)
			}
			if len(ids) == 0 {
				continue
			}
			spentQuery = spentQuery.Where("category_id IN ?", ids)
		}
		var spent int64
		if err := spentQuery.Select("COALESCE(SUM(amount), 0)").Scan(&spent).Error; err != nil {
			return nil, err
		}
		usage := float64(0)
		if budget.AmountLimit > 0 {
			usage = float64(spent) / float64(budget.AmountLimit) * 100
		}
		data.BudgetOverview = append(data.BudgetOverview, domain.BudgetOverviewItem{ID: budget.ID, Name: budget.Name, AmountLimit: budget.AmountLimit, SpentAmount: spent, RemainingAmount: budget.AmountLimit - spent, UsagePercent: usage, Currency: budget.Currency})
	}

	if err := transactionScope(r.db.WithContext(ctx), userID, from, to).
		Preload("Category").Preload("Creator").Order("transaction_date DESC, created_at DESC").Limit(filter.RecentLimit).Find(&data.RecentTransactions).Error; err != nil {
		return nil, err
	}

	now := time.Now()
	if err := r.db.WithContext(ctx).Model(&models.Job{}).Where("created_by = ? AND status NOT IN ? AND start_time >= ? AND start_time <= ?", userID, []models.JobStatus{models.JobStatusCompleted, models.JobStatusCancelled}, now, to).Count(&data.Summary.UpcomingJobs).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Model(&models.Job{}).Where("created_by = ? AND status = ? AND start_time >= ? AND start_time <= ?", userID, models.JobStatusCompleted, from, to).Count(&data.Summary.CompletedJobs).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Model(&models.Job{}).Where("created_by = ? AND start_time >= ? AND start_time <= ?", userID, from, to).Count(&data.Summary.TotalJobs).Error; err != nil {
		return nil, err
	}
	if err := r.db.WithContext(ctx).Where("created_by = ? AND status NOT IN ? AND start_time >= ? AND start_time <= ?", userID, []models.JobStatus{models.JobStatusCompleted, models.JobStatusCancelled}, now, to).Order("start_time ASC").Limit(filter.UpcomingLimit).Find(&data.UpcomingJobs).Error; err != nil {
		return nil, err
	}

	return data, nil
}
