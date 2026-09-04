package usecase

import (
	"context"
	"errors"
	"fmt"
	"personal-life/internal/models"
	accountDomain "personal-life/internal/modules/account/domain"
	"personal-life/internal/modules/goal/domain"
	"personal-life/internal/modules/goal/mapper"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	"time"

	"github.com/google/uuid"
)

type goalUsecase struct {
	goalRepo        domain.GoalRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
	accountRepo     accountDomain.AccountRepository
}

func NewGoalUsecase(
	goalRepo domain.GoalRepository,
	groupMemberRepo groupMemberDomain.GroupMemberRepository,
	accountRepo accountDomain.AccountRepository,
) domain.GoalUsecase {
	return &goalUsecase{
		goalRepo:        goalRepo,
		groupMemberRepo: groupMemberRepo,
		accountRepo:     accountRepo,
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
	if req.AccountID == nil || *req.AccountID == uuid.Nil {
		return nil, errors.New("account_id is required for deposit")
	}

	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return nil, err
	}

	account, err := u.accountRepo.GetByID(ctx, *req.AccountID)
	if err != nil || account == nil {
		return nil, errors.New("account not found")
	}
	if account.UserID != currentUserID {
		return nil, errors.New("selected account does not belong to you")
	}
	if !account.IsActive {
		return nil, errors.New("selected account is not active")
	}
	if account.CurrentBalance < req.Amount {
		return nil, errors.New("insufficient account balance: deposit amount exceeds current balance")
	}

	txDate := time.Now()
	if req.Date != "" {
		if t, err := time.Parse("2006-01-02", req.Date); err == nil {
			txDate = t
		}
	}

	goal.CurrentAmount += req.Amount
	if goal.CurrentAmount >= goal.TargetAmount && goal.CompletedAt == nil {
		now := time.Now()
		goal.CompletedAt = &now
	}

	gt := &models.GoalTransaction{
		ID:              uuid.New(),
		GoalID:          goal.ID,
		Type:            models.GoalTransactionTypeDeposit,
		Amount:          req.Amount,
		BalanceAfter:    goal.CurrentAmount,
		TransactionDate: txDate,
		Note:            req.Note,
		CreatedBy:       currentUserID,
	}

	txName := fmt.Sprintf("Nạp mục tiêu: %s", goal.Name)
	if req.Note != "" {
		txName = req.Note
	}

	tx := &models.Transaction{
		ID:              uuid.New(),
		Name:            txName,
		Code:            models.GenerateTransactionCode(),
		OwnerType:       goal.OwnerType,
		UserID:          goal.UserID,
		GroupID:         goal.GroupID,
		AccountID:       &account.ID,
		Type:            models.TransactionTypeGoalDeposit,
		Amount:          req.Amount,
		Currency:        account.Currency,
		TransactionDate: txDate,
		Status:          models.TransactionStatusCompleted,
		Description:     req.Note,
		CreatedBy:       currentUserID,
	}
	if tx.Currency == "" {
		tx.Currency = "VND"
	}

	if err := u.goalRepo.DepositFunds(ctx, goal, gt, account, tx); err != nil {
		return nil, err
	}

	return mapper.ToGoalTransactionResponse(gt), nil
}

func (u *goalUsecase) Withdraw(ctx context.Context, id uuid.UUID, req *domain.GoalFundRequestDTO, currentUserID uuid.UUID) (*domain.GoalTransactionResponseDTO, error) {
	goal, err := u.goalRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if err := u.assertAccess(ctx, goal, currentUserID); err != nil {
		return nil, err
	}

	if goal.CurrentAmount < req.Amount {
		return nil, errors.New("insufficient goal balance for withdrawal")
	}

	goal.CurrentAmount -= req.Amount

	txDate := time.Now()
	if req.Date != "" {
		if t, err := time.Parse("2006-01-02", req.Date); err == nil {
			txDate = t
		}
	}

	gt := &models.GoalTransaction{
		ID:              uuid.New(),
		GoalID:          goal.ID,
		Type:            models.GoalTransactionTypeWithdraw,
		Amount:          req.Amount,
		BalanceAfter:    goal.CurrentAmount,
		TransactionDate: txDate,
		Note:            req.Note,
		CreatedBy:       currentUserID,
	}

	var account *models.Account
	var tx *models.Transaction

	if req.AccountID != nil && *req.AccountID != uuid.Nil {
		acc, err := u.accountRepo.GetByID(ctx, *req.AccountID)
		if err != nil || acc == nil {
			return nil, errors.New("account not found")
		}
		if acc.UserID != currentUserID {
			return nil, errors.New("selected account does not belong to you")
		}
		if !acc.IsActive {
			return nil, errors.New("selected account is not active")
		}
		account = acc

		txName := fmt.Sprintf("Rút tiền từ mục tiêu: %s", goal.Name)
		if req.Note != "" {
			txName = req.Note
		}

		tx = &models.Transaction{
			ID:              uuid.New(),
			Name:            txName,
			Code:            models.GenerateTransactionCode(),
			OwnerType:       goal.OwnerType,
			UserID:          goal.UserID,
			GroupID:         goal.GroupID,
			AccountID:       &account.ID,
			Type:            models.TransactionTypeIncome,
			Amount:          req.Amount,
			Currency:        account.Currency,
			TransactionDate: txDate,
			Status:          models.TransactionStatusCompleted,
			Description:     req.Note,
			CreatedBy:       currentUserID,
		}
		if tx.Currency == "" {
			tx.Currency = "VND"
		}
	}

	if err := u.goalRepo.WithdrawFunds(ctx, goal, gt, account, tx); err != nil {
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
