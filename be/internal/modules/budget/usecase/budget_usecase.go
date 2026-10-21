package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"personal-life/internal/modules/budget/domain"
	"personal-life/internal/modules/budget/mapper"
	categoryDomain "personal-life/internal/modules/category/domain"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"

	"github.com/google/uuid"
)

type budgetUsecase struct {
	budgetRepo      domain.BudgetRepository
	categoryRepo    categoryDomain.CategoryRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
}

func NewBudgetUsecase(
	budgetRepo domain.BudgetRepository,
	categoryRepo categoryDomain.CategoryRepository,
	groupMemberRepo groupMemberDomain.GroupMemberRepository,
) domain.BudgetUsecase {
	return &budgetUsecase{
		budgetRepo:      budgetRepo,
		categoryRepo:    categoryRepo,
		groupMemberRepo: groupMemberRepo,
	}
}

func (u *budgetUsecase) CreateBudget(ctx context.Context, req *domain.CreateBudgetRequestDTO, currentUserID uuid.UUID) (*domain.BudgetResponseDTO, error) {
	if err := validateOwnerType(req.OwnerType); err != nil {
		return nil, err
	}
	if err := validateStatus(req.Status); err != nil {
		return nil, err
	}
	if err := validatePeriodType(req.PeriodType); err != nil {
		return nil, err
	}
	if err := validateScopeType(req.ScopeType); err != nil {
		return nil, err
	}
	if req.AlertThreshold != nil {
		if err := validateAlertThreshold(*req.AlertThreshold); err != nil {
			return nil, err
		}
	}
	if err := validateAmountLimit(req.AmountLimit); err != nil {
		return nil, err
	}

	startDate, err := mapper.ParseDate(req.StartDate)
	if err != nil {
		return nil, errors.New("invalid start_date format, expected YYYY-MM-DD")
	}
	endDate, err := mapper.ParseDate(req.EndDate)
	if err != nil {
		return nil, errors.New("invalid end_date format, expected YYYY-MM-DD")
	}
	if err := validateDateRange(startDate, endDate); err != nil {
		return nil, err
	}

	if req.OwnerType == models.OwnerTypeGroup {
		if req.GroupID == nil {
			return nil, errors.New("group_id is required for group budgets")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *req.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
		req.UserID = nil

		if req.ScopeType == models.ScopeTypeCategories {
			if len(req.CategoryIDs) == 0 {
				return nil, errors.New("category_ids are required when scope_type is 'categories'")
			}
			if err := u.validateCategories(ctx, req.CategoryIDs, models.OwnerTypeGroup, req.GroupID, currentUserID); err != nil {
				return nil, err
			}
		} else {
			req.CategoryIDs = nil
		}
	} else {
		req.OwnerType = models.OwnerTypeUser
		req.UserID = &currentUserID
		req.GroupID = nil

		if req.ScopeType == models.ScopeTypeCategories {
			if len(req.CategoryIDs) == 0 {
				return nil, errors.New("category_ids are required when scope_type is 'categories'")
			}
			if err := u.validateCategories(ctx, req.CategoryIDs, models.OwnerTypeUser, nil, currentUserID); err != nil {
				return nil, err
			}
		} else {
			req.CategoryIDs = nil
		}
	}

	budget, err := mapper.ToBudget(req, currentUserID)
	if err != nil {
		return nil, err
	}

	err = u.budgetRepo.Create(ctx, budget, req.CategoryIDs)
	if err != nil {
		return nil, err
	}

	// Fetch full entity with preloaded relations
	createdBudget, err := u.budgetRepo.GetByID(ctx, budget.ID)
	if err != nil {
		return mapper.ToBudgetResponse(budget), nil
	}

	return mapper.ToBudgetResponse(createdBudget), nil
}

func (u *budgetUsecase) GetBudgetByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.BudgetResponseDTO, error) {
	budget, err := u.budgetRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	switch budget.OwnerType {
	case models.OwnerTypeUser:
		if (budget.UserID != nil && *budget.UserID != currentUserID) && budget.CreatedBy != currentUserID {
			return nil, errors.New("access denied to this budget")
		}
	case models.OwnerTypeGroup:
		if budget.GroupID != nil {
			member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *budget.GroupID, currentUserID)
			if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
				return nil, errors.New("access denied to this group budget")
			}
		}
	}

	return mapper.ToBudgetResponse(budget), nil
}

func (u *budgetUsecase) GetAllBudgets(ctx context.Context, filter *domain.BudgetFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedBudgetResponseDTO, error) {
	if filter != nil && filter.GroupID != "" {
		groupUUID, err := uuid.Parse(filter.GroupID)
		if err != nil {
			return nil, errors.New("invalid group_id")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, groupUUID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}

	budgets, total, err := u.budgetRepo.GetAll(ctx, filter, currentUserID)
	if err != nil {
		return nil, err
	}

	page := 1
	limit := 10
	if filter != nil {
		if filter.Page > 0 {
			page = filter.Page
		}
		if filter.Limit > 0 {
			limit = filter.Limit
		}
	}

	items := mapper.ToBudgetResponseList(budgets)
	for i := range budgets {
		spent, err := u.budgetRepo.GetBudgetSpent(ctx, &budgets[i])
		if err != nil {
			return nil, err
		}
		items[i].SpentAmount = spent
		if budgets[i].AmountLimit > 0 {
			items[i].SpentPercentage = float64(spent) / float64(budgets[i].AmountLimit) * 100
		}
		items[i].IsExceeded = spent > budgets[i].AmountLimit
		items[i].IsAlert = budgets[i].AlertEnabled && items[i].SpentPercentage >= float64(budgets[i].AlertThreshold)
	}

	return &domain.PaginatedBudgetResponseDTO{
		Items: items,
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *budgetUsecase) UpdateBudget(ctx context.Context, id uuid.UUID, req *domain.UpdateBudgetRequestDTO, currentUserID uuid.UUID) (*domain.BudgetResponseDTO, error) {
	budget, err := u.budgetRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Permission checks
	switch budget.OwnerType {
	case models.OwnerTypeUser:
		if (budget.UserID != nil && *budget.UserID != currentUserID) && budget.CreatedBy != currentUserID {
			return nil, errors.New("only budget owner can update this budget")
		}
	case models.OwnerTypeGroup:
		if budget.GroupID == nil {
			return nil, errors.New("invalid group budget")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *budget.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}

	if req.Status != "" {
		if err := validateStatus(req.Status); err != nil {
			return nil, err
		}
		budget.Status = req.Status
	}
	if req.PeriodType != nil {
		if err := validatePeriodType(*req.PeriodType); err != nil {
			return nil, err
		}
		budget.PeriodType = *req.PeriodType
	}
	if req.ScopeType != nil {
		if err := validateScopeType(*req.ScopeType); err != nil {
			return nil, err
		}
	}
	if req.AlertThreshold != nil {
		if err := validateAlertThreshold(*req.AlertThreshold); err != nil {
			return nil, err
		}
		budget.AlertThreshold = *req.AlertThreshold
	}

	if req.Name != "" {
		budget.Name = req.Name
	}
	if req.Icon != "" {
		budget.Icon = req.Icon
	}
	if req.Description != "" {
		budget.Description = req.Description
	}
	if req.AmountLimit != nil {
		if err := validateAmountLimit(*req.AmountLimit); err != nil {
			return nil, err
		}
		budget.AmountLimit = *req.AmountLimit
	}

	if req.StartDate != "" {
		startDate, err := mapper.ParseDate(req.StartDate)
		if err != nil {
			return nil, errors.New("invalid start_date format, expected YYYY-MM-DD")
		}
		budget.StartDate = startDate
	}
	if req.EndDate != "" {
		endDate, err := mapper.ParseDate(req.EndDate)
		if err != nil {
			return nil, errors.New("invalid end_date format, expected YYYY-MM-DD")
		}
		budget.EndDate = endDate
	}
	if err := validateDateRange(budget.StartDate, budget.EndDate); err != nil {
		return nil, err
	}

	if req.AlertEnabled != nil {
		budget.AlertEnabled = *req.AlertEnabled
	}
	if req.AlertThreshold != nil {
		budget.AlertThreshold = *req.AlertThreshold
	}

	targetScope := budget.ScopeType
	if req.ScopeType != nil {
		targetScope = *req.ScopeType
		budget.ScopeType = targetScope
	}

	var categoryIDsToUpdate *[]uuid.UUID
	if targetScope == models.ScopeTypeAll {
		emptyList := []uuid.UUID{}
		categoryIDsToUpdate = &emptyList
	} else if req.CategoryIDs != nil {
		if err := u.validateCategories(ctx, *req.CategoryIDs, budget.OwnerType, budget.GroupID, currentUserID); err != nil {
			return nil, err
		}
		categoryIDsToUpdate = req.CategoryIDs
	}

	err = u.budgetRepo.Update(ctx, budget, categoryIDsToUpdate)
	if err != nil {
		return nil, err
	}

	updatedBudget, err := u.budgetRepo.GetByID(ctx, id)
	if err != nil {
		return mapper.ToBudgetResponse(budget), nil
	}

	return mapper.ToBudgetResponse(updatedBudget), nil
}

func (u *budgetUsecase) DeleteBudget(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	budget, err := u.budgetRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	// Permission checks
	switch budget.OwnerType {
	case models.OwnerTypeUser:
		if (budget.UserID != nil && *budget.UserID != currentUserID) && budget.CreatedBy != currentUserID {
			return errors.New("only budget owner can delete this budget")
		}
	case models.OwnerTypeGroup:
		if budget.GroupID == nil {
			return errors.New("invalid group budget")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *budget.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return errors.New("you are not an active member of this group")
		}
		if member.Role != models.GroupRoleOwner && member.Role != models.GroupRoleAdmin {
			return errors.New("only group owner or admin can delete group budgets")
		}
	}

	return u.budgetRepo.Delete(ctx, id)
}

func (u *budgetUsecase) GetBudgetTransactions(ctx context.Context, id uuid.UUID, filter *domain.BudgetTransactionsFilterDTO, currentUserID uuid.UUID) (*domain.BudgetTransactionsSummaryDTO, error) {
	budget, err := u.budgetRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Permission checks
	switch budget.OwnerType {
	case models.OwnerTypeUser:
		if (budget.UserID != nil && *budget.UserID != currentUserID) && budget.CreatedBy != currentUserID {
			return nil, errors.New("access denied to this budget")
		}
	case models.OwnerTypeGroup:
		if budget.GroupID != nil {
			member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *budget.GroupID, currentUserID)
			if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
				return nil, errors.New("access denied to this group budget")
			}
		}
	}

	if filter == nil {
		filter = &domain.BudgetTransactionsFilterDTO{Page: 1, Limit: 10}
	}
	if filter.Page <= 0 {
		filter.Page = 1
	}
	if filter.Limit <= 0 {
		filter.Limit = 10
	}

	transactions, total, totalSpent, err := u.budgetRepo.GetBudgetTransactions(ctx, budget, filter)
	if err != nil {
		return nil, err
	}

	spentPercentage := float64(0)
	if budget.AmountLimit > 0 {
		spentPercentage = (float64(totalSpent) / float64(budget.AmountLimit)) * 100
	}

	remainingAmount := budget.AmountLimit - totalSpent
	isExceeded := totalSpent > budget.AmountLimit
	isAlert := budget.AlertEnabled && (spentPercentage >= float64(budget.AlertThreshold))

	return &domain.BudgetTransactionsSummaryDTO{
		Budget:            *mapper.ToBudgetResponse(budget),
		TotalSpent:        totalSpent,
		AmountLimit:       budget.AmountLimit,
		RemainingAmount:   remainingAmount,
		SpentPercentage:   spentPercentage,
		IsAlert:           isAlert,
		IsExceeded:        isExceeded,
		TotalTransactions: total,
		Items:             mapper.ToBudgetTransactionItemList(transactions),
		Page:              filter.Page,
		Limit:             filter.Limit,
		Total:             total,
	}, nil
}
