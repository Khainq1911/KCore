package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"personal-life/internal/modules/goal/domain"
	"personal-life/internal/modules/goal/mapper"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	"time"

	"github.com/google/uuid"
)

type goalUsecase struct {
	goalRepo        domain.GoalRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
}

func NewGoalUsecase(goalRepo domain.GoalRepository, groupMemberRepo groupMemberDomain.GroupMemberRepository) domain.GoalUsecase {
	return &goalUsecase{
		goalRepo:        goalRepo,
		groupMemberRepo: groupMemberRepo,
	}
}

func (u *goalUsecase) CreateGoal(ctx context.Context, req *domain.CreateGoalRequestDTO, currentUserID uuid.UUID) (*domain.GoalResponseDTO, error) {
	if req.OwnerType == models.OwnerTypeGroup {
		if req.GroupID == nil {
			return nil, errors.New("group_id is required for group goals")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *req.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
		req.UserID = nil
	} else {
		req.OwnerType = models.OwnerTypeUser
		req.UserID = &currentUserID
		req.GroupID = nil
	}

	goal, err := mapper.ToGoal(req, currentUserID)
	if err != nil {
		return nil, err
	}

	if err := u.goalRepo.Create(ctx, goal); err != nil {
		return nil, err
	}

	return mapper.ToGoalResponse(goal), nil
}

func (u *goalUsecase) GetGoalByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.GoalResponseDTO, error) {
	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return nil, err
	}

	return mapper.ToGoalResponse(goal), nil
}

func (u *goalUsecase) GetAllGoals(ctx context.Context, filter *domain.GoalFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedGoalResponseDTO, error) {
	goals, total, err := u.goalRepo.GetAll(ctx, filter, currentUserID)
	if err != nil {
		return nil, err
	}

	page, limit := 1, 10
	if filter != nil {
		if filter.Page > 0 {
			page = filter.Page
		}
		if filter.Limit > 0 {
			limit = filter.Limit
		}
	}

	return &domain.PaginatedGoalResponseDTO{
		Items: mapper.ToGoalResponseList(goals),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *goalUsecase) UpdateGoal(ctx context.Context, id uuid.UUID, req *domain.UpdateGoalRequestDTO, currentUserID uuid.UUID) (*domain.GoalResponseDTO, error) {
	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return nil, err
	}

	if req.Name != "" {
		goal.Name = req.Name
	}
	if req.Icon != "" {
		goal.Icon = req.Icon
	}
	if req.Color != "" {
		goal.Color = req.Color
	}
	if req.Status != "" {
		goal.Status = req.Status
	}
	if req.Description != "" {
		goal.Description = req.Description
	}
	if req.TargetAmount != nil {
		goal.TargetAmount = *req.TargetAmount
	}
	if req.StartDate != "" {
		if t, err := time.Parse("2006-01-02", req.StartDate); err == nil {
			goal.StartDate = t
		}
	}
	if req.EndDate != "" {
		if t, err := time.Parse("2006-01-02", req.EndDate); err == nil {
			goal.EndDate = t
		}
	}

	updatedBy := currentUserID
	goal.UpdatedBy = &updatedBy

	if err := u.goalRepo.Update(ctx, goal); err != nil {
		return nil, err
	}

	return mapper.ToGoalResponse(goal), nil
}

func (u *goalUsecase) DeleteGoal(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return err
	}
	return u.goalRepo.SoftDelete(ctx, id)
}

func (u *goalUsecase) Deposit(ctx context.Context, id uuid.UUID, req *domain.GoalFundRequestDTO, currentUserID uuid.UUID) (*domain.GoalTransactionResponseDTO, error) {
	return u.applyFunds(ctx, id, req, currentUserID, models.GoalTransactionTypeDeposit)
}

func (u *goalUsecase) Withdraw(ctx context.Context, id uuid.UUID, req *domain.GoalFundRequestDTO, currentUserID uuid.UUID) (*domain.GoalTransactionResponseDTO, error) {
	return u.applyFunds(ctx, id, req, currentUserID, models.GoalTransactionTypeWithdraw)
}

func (u *goalUsecase) applyFunds(ctx context.Context, id uuid.UUID, req *domain.GoalFundRequestDTO, currentUserID uuid.UUID, txType models.GoalTransactionType) (*domain.GoalTransactionResponseDTO, error) {
	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return nil, err
	}

	if txType == models.GoalTransactionTypeWithdraw {
		if goal.CurrentAmount < req.Amount {
			return nil, errors.New("insufficient goal balance for withdrawal")
		}
		goal.CurrentAmount -= req.Amount
	} else {
		goal.CurrentAmount += req.Amount
		if goal.CurrentAmount >= goal.TargetAmount {
			now := time.Now()
			goal.CompletedAt = &now
		}
	}

	txDate := time.Now()
	if req.Date != "" {
		if t, err := time.Parse("2006-01-02", req.Date); err == nil {
			txDate = t
		}
	}

	gt := &models.GoalTransaction{
		GoalID:          goal.ID,
		Type:            txType,
		Amount:          req.Amount,
		BalanceAfter:    goal.CurrentAmount,
		TransactionDate: txDate,
		Note:            req.Note,
		CreatedBy:       currentUserID,
	}

	if err := u.goalRepo.AddFunds(ctx, goal, gt); err != nil {
		return nil, err
	}

	return mapper.ToGoalTransactionResponse(gt), nil
}

func (u *goalUsecase) GetGoalTransactions(ctx context.Context, id uuid.UUID, filter *domain.GoalTransactionFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedGoalTransactionResponseDTO, error) {
	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return nil, err
	}

	txs, total, err := u.goalRepo.GetTransactions(ctx, id, filter)
	if err != nil {
		return nil, err
	}

	page, limit := 1, 10
	if filter != nil {
		if filter.Page > 0 {
			page = filter.Page
		}
		if filter.Limit > 0 {
			limit = filter.Limit
		}
	}

	return &domain.PaginatedGoalTransactionResponseDTO{
		Items: mapper.ToGoalTransactionResponseList(txs),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

// assertAccess verifies the current user is the owner or an active group member.
func (u *goalUsecase) assertAccess(ctx context.Context, goal *models.Goal, currentUserID uuid.UUID) error {
	switch goal.OwnerType {
	case models.OwnerTypeUser:
		if goal.UserID != nil && *goal.UserID != currentUserID && goal.CreatedBy != currentUserID {
			return errors.New("access denied to this goal")
		}
	case models.OwnerTypeGroup:
		if goal.GroupID != nil {
			member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *goal.GroupID, currentUserID)
			if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
				return errors.New("access denied to this group goal")
			}
		}
	}
	return nil
}
