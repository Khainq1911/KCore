package domain

import (
	"context"
	"personal-life/internal/models"
	jobDomain "personal-life/internal/modules/job/domain"
	transactionDomain "personal-life/internal/modules/transaction/domain"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "dashboard:view", Name: "View Dashboard", Path: "/api/v1/dashboard", Method: "GET"},
}

type DashboardFilter struct {
	DateFrom      time.Time
	DateTo        time.Time
	RecentLimit   int
	UpcomingLimit int
}

type DashboardPeriod struct {
	From string `json:"from"`
	To   string `json:"to"`
}

type DashboardSummary struct {
	Income               int64   `json:"income"`
	Expense              int64   `json:"expense"`
	Balance              int64   `json:"balance"`
	IncomeChangePercent  float64 `json:"income_change_percent"`
	ExpenseChangePercent float64 `json:"expense_change_percent"`
	CompletedJobs        int64   `json:"completed_jobs"`
	TotalJobs            int64   `json:"total_jobs"`
	UpcomingJobs         int64   `json:"upcoming_jobs"`
}

type SpendingTrendItem struct {
	Label   string `json:"label"`
	From    string `json:"from"`
	To      string `json:"to"`
	Income  int64  `json:"income"`
	Expense int64  `json:"expense"`
}

type BudgetOverviewItem struct {
	ID              uuid.UUID `json:"id"`
	Name            string    `json:"name"`
	AmountLimit     int64     `json:"amount_limit"`
	SpentAmount     int64     `json:"spent_amount"`
	RemainingAmount int64     `json:"remaining_amount"`
	UsagePercent    float64   `json:"usage_percent"`
	Currency        string    `json:"currency"`
}

type DashboardData struct {
	Period             DashboardPeriod      `json:"period"`
	Summary            DashboardSummary     `json:"summary"`
	SpendingTrend      []SpendingTrendItem  `json:"spending_trend"`
	BudgetOverview     []BudgetOverviewItem `json:"budget_overview"`
	RecentTransactions []models.Transaction `json:"-"`
	UpcomingJobs       []models.Job         `json:"-"`
}

type DashboardResponse struct {
	Period             DashboardPeriod                            `json:"period"`
	Summary            DashboardSummary                           `json:"summary"`
	SpendingTrend      []SpendingTrendItem                        `json:"spending_trend"`
	BudgetOverview     []BudgetOverviewItem                       `json:"budget_overview"`
	RecentTransactions []transactionDomain.TransactionResponseDTO `json:"recent_transactions"`
	UpcomingJobs       []jobDomain.JobResponse                    `json:"upcoming_jobs"`
}

type Repository interface {
	GetDashboard(context.Context, *DashboardFilter, uuid.UUID) (*DashboardData, error)
}

type Usecase interface {
	GetDashboard(context.Context, *DashboardFilter, uuid.UUID) (*DashboardResponse, error)
}
