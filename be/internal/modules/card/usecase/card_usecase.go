package usecase

import (
	"context"
	"errors"
	accountDomain "personal-life/internal/modules/account/domain"
	"personal-life/internal/modules/card/domain"
	"personal-life/internal/modules/card/mapper"

	"github.com/google/uuid"
)

type cardUsecase struct {
	cardRepo    domain.CardRepository
	accountRepo accountDomain.AccountRepository
}

func NewCardUsecase(cardRepo domain.CardRepository, accountRepo accountDomain.AccountRepository) domain.CardUsecase {
	return &cardUsecase{
		cardRepo:    cardRepo,
		accountRepo: accountRepo,
	}
}

func (u *cardUsecase) CreateCard(ctx context.Context, req *domain.CreateCardRequestDTO, currentUserID uuid.UUID) (*domain.CardResponseDTO, error) {
	account, err := u.accountRepo.GetByID(ctx, req.AccountID)
	if err != nil {
		return nil, errors.New("account not found")
	}

	if account.UserID != currentUserID {
		return nil, errors.New("access denied")
	}

	card := mapper.ToCard(req)

	if err := u.cardRepo.Create(ctx, card); err != nil {
		return nil, err
	}

	created, err := u.cardRepo.GetByID(ctx, card.ID)
	if err != nil {
		return mapper.ToCardResponse(card), nil
	}

	return mapper.ToCardResponse(created), nil
}

func (u *cardUsecase) GetCardByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.CardResponseDTO, error) {
	card, err := u.cardRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if card.Account == nil || card.Account.UserID != currentUserID {
		return nil, errors.New("access denied")
	}

	return mapper.ToCardResponse(card), nil
}

func (u *cardUsecase) GetAllCards(ctx context.Context, filter *domain.CardFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedCardResponseDTO, error) {
	cards, total, err := u.cardRepo.GetAll(ctx, filter, currentUserID)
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

	return &domain.PaginatedCardResponseDTO{
		Items: mapper.ToCardResponseList(cards),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *cardUsecase) UpdateCard(ctx context.Context, id uuid.UUID, req *domain.UpdateCardRequestDTO, currentUserID uuid.UUID) (*domain.CardResponseDTO, error) {
	existing, err := u.cardRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if existing.Account == nil || existing.Account.UserID != currentUserID {
		return nil, errors.New("access denied")
	}

	if req.AccountID != nil && *req.AccountID != existing.AccountID {
		newAccount, err := u.accountRepo.GetByID(ctx, *req.AccountID)
		if err != nil {
			return nil, errors.New("account not found")
		}
		if newAccount.UserID != currentUserID {
			return nil, errors.New("access denied")
		}
		existing.AccountID = *req.AccountID
	}

	if req.CardType != nil {
		existing.CardType = *req.CardType
	}
	if req.CardNetwork != nil {
		existing.CardNetwork = *req.CardNetwork
	}
	if req.CardName != "" {
		existing.CardName = req.CardName
	}
	if req.Last4Digits != "" {
		existing.Last4Digits = req.Last4Digits
	}
	if req.ExpiryMonth != nil {
		existing.ExpiryMonth = req.ExpiryMonth
	}
	if req.ExpiryYear != nil {
		existing.ExpiryYear = req.ExpiryYear
	}
	if req.CreditLimit != nil {
		existing.CreditLimit = *req.CreditLimit
	}
	if req.StatementDate != nil {
		existing.StatementDate = req.StatementDate
	}
	if req.PaymentDueDate != nil {
		existing.PaymentDueDate = req.PaymentDueDate
	}
	if req.IsActive != nil {
		existing.IsActive = *req.IsActive
	}

	if err := u.cardRepo.Update(ctx, existing); err != nil {
		return nil, err
	}

	updated, err := u.cardRepo.GetByID(ctx, id)
	if err != nil {
		return mapper.ToCardResponse(existing), nil
	}

	return mapper.ToCardResponse(updated), nil
}

func (u *cardUsecase) DeleteCard(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	existing, err := u.cardRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if existing.Account == nil || existing.Account.UserID != currentUserID {
		return errors.New("access denied")
	}

	return u.cardRepo.Delete(ctx, id)
}
