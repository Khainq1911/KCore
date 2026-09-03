package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	accountDomain "personal-life/internal/modules/account/domain"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	"personal-life/internal/modules/group/domain"
	"personal-life/internal/modules/group/mapper"
	"time"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type groupUsecase struct {
	groupRepo       domain.GroupRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
	accountRepo     accountDomain.AccountRepository
	groupEnforcer   *casbin.Enforcer
}

func NewGroupUsecase(
	groupRepo domain.GroupRepository,
	groupMemberRepo groupMemberDomain.GroupMemberRepository,
	accountRepo accountDomain.AccountRepository,
	groupEnforcer *casbin.Enforcer,
) domain.GroupUsecase {
	return &groupUsecase{
		groupRepo:       groupRepo,
		groupMemberRepo: groupMemberRepo,
		accountRepo:     accountRepo,
		groupEnforcer:   groupEnforcer,
	}
}

func (u *groupUsecase) CreateGroup(ctx context.Context, req *domain.CreateGroupRequestDTO, userID uuid.UUID) (*domain.GroupResponseDTO, error) {
	group := mapper.ToGroup(req, userID)
	err := u.groupRepo.Create(ctx, group)
	if err != nil {
		return nil, err
	}

	// Add the grouping policy to Casbin for the creator (owner)
	_, err = u.groupEnforcer.AddGroupingPolicy(userID.String(), "owner", group.ID.String())
	if err != nil {
		// Log the error but don't fail the request completely since the group is already created
		// In a production system, you might want a saga or retry mechanism
	}

	return mapper.ToGroupResponse(group), nil
}

func (u *groupUsecase) GetGroupByID(ctx context.Context, id uuid.UUID) (*domain.GroupResponseDTO, error) {
	group, err := u.groupRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupResponse(group), nil
}

func (u *groupUsecase) GetAllGroups(ctx context.Context, filter *domain.GroupFilterDTO) (*domain.PaginatedGroupResponseDTO, error) {
	groups, total, err := u.groupRepo.GetAll(ctx, filter)
	if err != nil {
		return nil, err
	}
	return &domain.PaginatedGroupResponseDTO{
		Items: mapper.ToGroupResponseList(groups),
		Total: total,
		Page:  filter.Page,
		Limit: filter.Limit,
	}, nil
}

func (u *groupUsecase) UpdateGroup(ctx context.Context, id uuid.UUID, req *domain.UpdateGroupRequestDTO) (*domain.GroupResponseDTO, error) {
	group, err := u.groupRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		group.Name = req.Name
	}
	if req.Code != "" {
		group.Code = req.Code
	}
	if req.Status != "" {
		group.Status = req.Status
	}
	if req.Description != "" {
		group.Description = req.Description
	}

	err = u.groupRepo.Update(ctx, group)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupResponse(group), nil
}

func (u *groupUsecase) DeleteGroup(ctx context.Context, id uuid.UUID) error {
	return u.groupRepo.Delete(ctx, id)
}

func (u *groupUsecase) Deposit(ctx context.Context, groupID uuid.UUID, req *domain.GroupDepositRequestDTO, currentUserID uuid.UUID) (*domain.GroupDepositResponseDTO, error) {
	group, err := u.groupRepo.GetByID(ctx, groupID)
	if err != nil || group == nil {
		return nil, errors.New("group not found")
	}

	// Verify current user is an active member of this group
	member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, groupID, currentUserID)
	if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
		return nil, errors.New("you are not an active member of this group")
	}

	// Verify account
	account, err := u.accountRepo.GetByID(ctx, req.AccountID)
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

	name := "Nạp quỹ nhóm: " + group.Name
	if req.Note != "" {
		name = req.Note
	}

	tx := &models.Transaction{
		ID:              uuid.New(),
		Name:            name,
		Code:            models.GenerateTransactionCode(),
		OwnerType:       models.OwnerTypeGroup,
		GroupID:         &group.ID,
		AccountID:       &account.ID,
		Type:            models.TransactionTypeGroupDeposit,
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

	if err := u.groupRepo.DepositFunds(ctx, group, account, tx); err != nil {
		return nil, err
	}

	return &domain.GroupDepositResponseDTO{
		TransactionID:   tx.ID,
		GroupID:         group.ID,
		GroupName:       group.Name,
		AccountID:       account.ID,
		Amount:          req.Amount,
		GroupBalance:    group.Balance + req.Amount,
		TransactionDate: txDate.Format("2006-01-02"),
		Note:            req.Note,
	}, nil
}

