package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	accountDomain "personal-life/internal/modules/account/domain"
	categoryDomain "personal-life/internal/modules/category/domain"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	"personal-life/internal/modules/transaction/domain"
	"personal-life/internal/modules/transaction/mapper"

	"github.com/google/uuid"
)

type transactionUsecase struct {
	txRepo          domain.TransactionRepository
	categoryRepo    categoryDomain.CategoryRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
	accountRepo     accountDomain.AccountRepository
}

func NewTransactionUsecase(
	txRepo domain.TransactionRepository,
	categoryRepo categoryDomain.CategoryRepository,
	groupMemberRepo groupMemberDomain.GroupMemberRepository,
	accountRepo accountDomain.AccountRepository,
) domain.TransactionUsecase {
	return &transactionUsecase{
		txRepo:          txRepo,
		categoryRepo:    categoryRepo,
		groupMemberRepo: groupMemberRepo,
		accountRepo:     accountRepo,
	}
}

func (u *transactionUsecase) CreateTransaction(ctx context.Context, req *domain.CreateTransactionRequestDTO, currentUserID uuid.UUID) (*domain.TransactionResponseDTO, error) {
	// Validate category if provided
	var category *models.Category
	if req.CategoryID != nil && *req.CategoryID != uuid.Nil {
		var err error
		category, err = u.categoryRepo.GetByID(ctx, *req.CategoryID)
		if err != nil || category == nil {
			return nil, errors.New("category not found")
		}
	}

	if req.OwnerType == models.OwnerTypeGroup {
		if req.GroupID == nil {
			return nil, errors.New("group_id is required for group transactions")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *req.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
		if category != nil {
			if category.OwnerType != models.OwnerTypeGroup || category.GroupID == nil || *category.GroupID != *req.GroupID {
				return nil, errors.New("selected category does not belong to this group")
			}
		}
		req.UserID = nil
	} else {
		req.OwnerType = models.OwnerTypeUser
		req.UserID = &currentUserID
		req.GroupID = nil

		if category != nil {
			if category.OwnerType != models.OwnerTypeUser || (category.UserID != nil && *category.UserID != currentUserID && category.CreatedBy != currentUserID) {
				return nil, errors.New("selected category does not belong to your personal account")
			}
		}
	}

	// Category type must match transaction type if category is provided
	if category != nil {
		switch req.Type {
		case models.TransactionTypeIncome, models.TransactionTypeRefund:
			if category.Type != models.TransactionTypeIncome {
				return nil, errors.New("category type must be income for this transaction type")
			}
		case models.TransactionTypeExpense, models.TransactionTypeTransfer, models.TransactionTypeGroupDeposit, models.TransactionTypeGoalDeposit:
			if category.Type != models.TransactionTypeExpense {
				return nil, errors.New("category type must be expense for this transaction type")
			}
		case models.TransactionTypeAdjustment:
			// compatible with any category
		default:
			if category.Type != req.Type {
				return nil, errors.New("category type does not match transaction type")
			}
		}
	}

	// Validate account (required)
	if req.AccountID == uuid.Nil {
		return nil, errors.New("account is required for transaction")
	}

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

	// Check balance when transaction deducts from account
	isDeduction := false
	switch req.Type {
	case models.TransactionTypeExpense, models.TransactionTypeTransfer, models.TransactionTypeGroupDeposit, models.TransactionTypeGoalDeposit, models.TransactionTypeAdjustment:
		isDeduction = true
	default:
		if req.Type != models.TransactionTypeIncome && req.Type != models.TransactionTypeRefund {
			isDeduction = true
		}
	}

	if isDeduction && account.CurrentBalance < req.Amount {
		return nil, errors.New("insufficient account balance: transaction amount exceeds current balance")
	}

	tx := mapper.ToTransaction(req, currentUserID)
	err = u.txRepo.Create(ctx, tx)
	if err != nil {
		return nil, err
	}

	tx.Category = category
	return mapper.ToTransactionResponse(tx), nil
}

func (u *transactionUsecase) GetTransactionByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.TransactionResponseDTO, error) {
	tx, err := u.txRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	switch tx.OwnerType {
	case models.OwnerTypeUser:
		if (tx.UserID != nil && *tx.UserID != currentUserID) && tx.CreatedBy != currentUserID {
			return nil, errors.New("access denied to this transaction")
		}
	case models.OwnerTypeGroup:
		if tx.GroupID != nil {
			member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *tx.GroupID, currentUserID)
			if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
				return nil, errors.New("access denied to this group transaction")
			}
		}
	}

	return mapper.ToTransactionResponse(tx), nil
}

func (u *transactionUsecase) GetAllTransactions(ctx context.Context, filter *domain.TransactionFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedTransactionResponseDTO, error) {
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

	transactions, total, err := u.txRepo.GetAll(ctx, filter, currentUserID)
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

	return &domain.PaginatedTransactionResponseDTO{
		Items: mapper.ToTransactionResponseList(transactions),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *transactionUsecase) UpdateTransaction(ctx context.Context, id uuid.UUID, req *domain.UpdateTransactionRequestDTO, currentUserID uuid.UUID) (*domain.TransactionResponseDTO, error) {
	tx, err := u.txRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Permission checks
	switch tx.OwnerType {
	case models.OwnerTypeUser:
		if (tx.UserID != nil && *tx.UserID != currentUserID) && tx.CreatedBy != currentUserID {
			return nil, errors.New("only transaction owner can update this transaction")
		}
	case models.OwnerTypeGroup:
		if tx.GroupID == nil {
			return nil, errors.New("invalid group transaction")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *tx.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}

	// If category is changing, validate category
	if req.CategoryID != nil {
		if *req.CategoryID == uuid.Nil {
			tx.CategoryID = nil
			tx.Category = nil
		} else if tx.CategoryID == nil || *req.CategoryID != *tx.CategoryID {
			newCategory, err := u.categoryRepo.GetByID(ctx, *req.CategoryID)
			if err != nil || newCategory == nil {
				return nil, errors.New("category not found")
			}
			if tx.OwnerType == models.OwnerTypeGroup {
				if newCategory.OwnerType != models.OwnerTypeGroup || newCategory.GroupID == nil || *newCategory.GroupID != *tx.GroupID {
					return nil, errors.New("selected category does not belong to this group")
				}
			} else {
				if newCategory.OwnerType != models.OwnerTypeUser || (newCategory.UserID != nil && *newCategory.UserID != currentUserID && newCategory.CreatedBy != currentUserID) {
					return nil, errors.New("selected category does not belong to your personal account")
				}
			}
			// Category type must match transaction type
			effectiveType := tx.Type
			if req.Type != "" {
				effectiveType = req.Type
			}
			if newCategory.Type != effectiveType {
				return nil, errors.New("category type does not match transaction type")
			}
			tx.CategoryID = req.CategoryID
			tx.Category = newCategory
		}
	}

	if req.Name != "" {
		tx.Name = req.Name
	}
	if req.Status != "" {
		tx.Status = req.Status
	}
	if req.Description != "" {
		tx.Description = req.Description
	}
	if req.Type != "" {
		tx.Type = req.Type
	}
	if req.Amount != nil {
		tx.Amount = *req.Amount
	}

	err = u.txRepo.Update(ctx, tx)
	if err != nil {
		return nil, err
	}

	return mapper.ToTransactionResponse(tx), nil
}

func (u *transactionUsecase) DeleteTransaction(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	tx, err := u.txRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	// Permission checks
	switch tx.OwnerType {
	case models.OwnerTypeUser:
		if (tx.UserID != nil && *tx.UserID != currentUserID) && tx.CreatedBy != currentUserID {
			return errors.New("only transaction owner can delete this transaction")
		}
	case models.OwnerTypeGroup:
		if tx.GroupID == nil {
			return errors.New("invalid group transaction")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *tx.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return errors.New("you are not an active member of this group")
		}
	}

	return u.txRepo.Delete(ctx, id)
}
