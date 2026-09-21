package usecase

import (
	"context"
	"personal-life/internal/modules/dashboard/domain"
	jobMapper "personal-life/internal/modules/job/mapper"
	transactionMapper "personal-life/internal/modules/transaction/mapper"

	"github.com/google/uuid"
)

type dashboardUsecase struct{ repo domain.Repository }

func NewDashboardUsecase(repo domain.Repository) domain.Usecase { return &dashboardUsecase{repo: repo} }

func (u *dashboardUsecase) GetDashboard(ctx context.Context, filter *domain.DashboardFilter, userID uuid.UUID) (*domain.DashboardResponse, error) {
	data, err := u.repo.GetDashboard(ctx, filter, userID)
	if err != nil {
		return nil, err
	}
	return &domain.DashboardResponse{
		Period:             data.Period,
		Summary:            data.Summary,
		SpendingTrend:      data.SpendingTrend,
		BudgetOverview:     data.BudgetOverview,
		RecentTransactions: transactionMapper.ToTransactionResponseList(data.RecentTransactions),
		UpcomingJobs:       jobMapper.ToResponseList(data.UpcomingJobs),
	}, nil
}
