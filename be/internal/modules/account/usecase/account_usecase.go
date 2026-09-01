package usecase

import (
	"context"
	"errors"
	"personal-life/internal/modules/account/domain"
	"personal-life/internal/modules/account/mapper"
	institutionDomain "personal-life/internal/modules/institution/domain"

	"github.com/google/uuid"
)

type accountUsecase struct {
	accountRepo     domain.AccountRepository
	institutionRepo institutionDomain.InstitutionRepository
}

func NewAccountUsecase(accountRepo domain.AccountRepository, institutionRepo institutionDomain.InstitutionRepository) domain.AccountUsecase {
	return &accountUsecase{
		accountRepo:     accountRepo,
		institutionRepo: institutionRepo,
	}
}

func (u *accountUsecase) CreateAccount(ctx context.Context, req *domain.CreateAccountRequestDTO, currentUserID uuid.UUID) (*domain.AccountResponseDTO, error) {
	if req.InstitutionID != nil {
		if _, err := u.institutionRepo.GetByID(ctx, *req.InstitutionID); err != nil {
			return nil, errors.New("institution not found")
		}
	}

	account := mapper.ToAccount(req, currentUserID)

	if err := u.accountRepo.Create(ctx, account); err != nil {
		return nil, err
	}

	created, err := u.accountRepo.GetByID(ctx, account.ID)
	if err != nil {
		return mapper.ToAccountResponse(account), nil
	}

	return mapper.ToAccountResponse(created), nil
}

func (u *accountUsecase) GetAccountByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.AccountResponseDTO, error) {
	account, err := u.accountRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if account.UserID != currentUserID {
		return nil, errors.New("access denied")
	}

	return mapper.ToAccountResponse(account), nil
}

func (u *accountUsecase) GetAllAccounts(ctx context.Context, filter *domain.AccountFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedAccountResponseDTO, error) {
	accounts, total, err := u.accountRepo.GetAll(ctx, filter, currentUserID)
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

	return &domain.PaginatedAccountResponseDTO{
		Items: mapper.ToAccountResponseList(accounts),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *accountUsecase) UpdateAccount(ctx context.Context, id uuid.UUID, req *domain.UpdateAccountRequestDTO, currentUserID uuid.UUID) (*domain.AccountResponseDTO, error) {
	existing, err := u.accountRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if existing.UserID != currentUserID {
		return nil, errors.New("access denied")
	}

	if req.InstitutionID != nil {
		if _, err := u.institutionRepo.GetByID(ctx, *req.InstitutionID); err != nil {
			return nil, errors.New("institution not found")
		}
		existing.InstitutionID = req.InstitutionID
	}

	if req.AccountName != "" {
		existing.AccountName = req.AccountName
	}
	if req.AccountNumberMask != "" {
		existing.AccountNumberMask = req.AccountNumberMask
	}
	if req.AccountType != nil {
		existing.AccountType = *req.AccountType
	}
	if req.Currency != "" {
		existing.Currency = req.Currency
	}
	if req.CurrentBalance != nil {
		existing.CurrentBalance = *req.CurrentBalance
	}
	if req.IsActive != nil {
		existing.IsActive = *req.IsActive
	}

	if err := u.accountRepo.Update(ctx, existing); err != nil {
		return nil, err
	}

	updated, err := u.accountRepo.GetByID(ctx, id)
	if err != nil {
		return mapper.ToAccountResponse(existing), nil
	}

	return mapper.ToAccountResponse(updated), nil
}

func (u *accountUsecase) DeleteAccount(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	existing, err := u.accountRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if existing.UserID != currentUserID {
		return errors.New("access denied")
	}

	return u.accountRepo.Delete(ctx, id)
}
