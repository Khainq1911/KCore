package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/account/domain"
	institutionMapper "personal-life/internal/modules/institution/mapper"

	"github.com/google/uuid"
)

func ToAccountResponse(account *models.Account) *domain.AccountResponseDTO {
	if account == nil {
		return nil
	}

	res := &domain.AccountResponseDTO{
		ID:                account.ID,
		UserID:            account.UserID,
		InstitutionID:     account.InstitutionID,
		AccountName:       account.AccountName,
		AccountNumberMask: account.AccountNumberMask,
		AccountType:       account.AccountType,
		Currency:          account.Currency,
		CurrentBalance:    account.CurrentBalance,
		IsActive:          account.IsActive,
		CreatedAt:         account.CreatedAt,
		UpdatedAt:         account.UpdatedAt,
	}

	if account.Institution != nil {
		res.Institution = institutionMapper.ToInstitutionResponse(account.Institution)
	}

	return res
}

func ToAccountResponseList(accounts []models.Account) []domain.AccountResponseDTO {
	var list []domain.AccountResponseDTO
	for _, acc := range accounts {
		list = append(list, *ToAccountResponse(&acc))
	}
	if list == nil {
		return []domain.AccountResponseDTO{}
	}
	return list
}

func ToAccount(req *domain.CreateAccountRequestDTO, userID uuid.UUID) *models.Account {
	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	currency := "VND"
	if req.Currency != "" {
		currency = req.Currency
	}

	var currentBalance int64
	if req.CurrentBalance != nil {
		currentBalance = *req.CurrentBalance
	}

	return &models.Account{
		UserID:            userID,
		InstitutionID:     req.InstitutionID,
		AccountName:       req.AccountName,
		AccountNumberMask: req.AccountNumberMask,
		AccountType:       req.AccountType,
		Currency:          currency,
		CurrentBalance:    currentBalance,
		IsActive:          isActive,
	}
}
