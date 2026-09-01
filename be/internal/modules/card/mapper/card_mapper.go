package mapper

import (
	"personal-life/internal/models"
	accountMapper "personal-life/internal/modules/account/mapper"
	"personal-life/internal/modules/card/domain"
)

func ToCardResponse(card *models.Card) *domain.CardResponseDTO {
	if card == nil {
		return nil
	}

	res := &domain.CardResponseDTO{
		ID:             card.ID,
		AccountID:      card.AccountID,
		CardType:       card.CardType,
		CardNetwork:    card.CardNetwork,
		CardName:       card.CardName,
		Last4Digits:    card.Last4Digits,
		ExpiryMonth:    card.ExpiryMonth,
		ExpiryYear:     card.ExpiryYear,
		CreditLimit:    card.CreditLimit,
		StatementDate:  card.StatementDate,
		PaymentDueDate: card.PaymentDueDate,
		IsActive:       card.IsActive,
		CreatedAt:      card.CreatedAt,
		UpdatedAt:      card.UpdatedAt,
	}

	if card.Account != nil {
		res.Account = accountMapper.ToAccountResponse(card.Account)
	}

	return res
}

func ToCardResponseList(cards []models.Card) []domain.CardResponseDTO {
	var list []domain.CardResponseDTO
	for _, c := range cards {
		list = append(list, *ToCardResponse(&c))
	}
	if list == nil {
		return []domain.CardResponseDTO{}
	}
	return list
}

func ToCard(req *domain.CreateCardRequestDTO) *models.Card {
	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	var creditLimit int64
	if req.CreditLimit != nil {
		creditLimit = *req.CreditLimit
	}

	return &models.Card{
		AccountID:      req.AccountID,
		CardType:       req.CardType,
		CardNetwork:    req.CardNetwork,
		CardName:       req.CardName,
		Last4Digits:    req.Last4Digits,
		ExpiryMonth:    req.ExpiryMonth,
		ExpiryYear:     req.ExpiryYear,
		CreditLimit:    creditLimit,
		StatementDate:  req.StatementDate,
		PaymentDueDate: req.PaymentDueDate,
		IsActive:       isActive,
	}
}
