package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/transaction/domain"

	"github.com/google/uuid"
)

func ToTransactionResponse(tx *models.Transaction) *domain.TransactionResponseDTO {
	if tx == nil {
		return nil
	}

	var categorySummary *domain.CategorySummaryDTO
	if tx.Category != nil {
		categorySummary = &domain.CategorySummaryDTO{
			ID:   tx.Category.ID,
			Name: tx.Category.Name,
			Code: tx.Category.Code,
		}
	}

	return &domain.TransactionResponseDTO{
		ID:          tx.ID,
		Status:      tx.Status,
		Description: tx.Description,
		Name:        tx.Name,
		OwnerType:   tx.OwnerType,
		Code:        tx.Code,
		UserID:      tx.UserID,
		GroupID:     tx.GroupID,
		Type:        tx.Type,
		CategoryID:  tx.CategoryID,
		Category:    categorySummary,
		Amount:      tx.Amount,
		CreatedBy:   tx.CreatedBy,
		CreatedAt:   tx.CreatedAt,
		UpdatedAt:   tx.UpdatedAt,
	}
}

func ToTransactionResponseList(transactions []models.Transaction) []domain.TransactionResponseDTO {
	var list []domain.TransactionResponseDTO
	for _, tx := range transactions {
		list = append(list, *ToTransactionResponse(&tx))
	}
	if list == nil {
		return []domain.TransactionResponseDTO{}
	}
	return list
}

func ToTransaction(req *domain.CreateTransactionRequestDTO, userID uuid.UUID) *models.Transaction {
	status := models.StatusActive
	if req.Status != "" {
		status = req.Status
	}

	ownerType := models.OwnerTypeUser
	if req.OwnerType != "" {
		ownerType = req.OwnerType
	}

	return &models.Transaction{
		Status:      status,
		Description: req.Description,
		Name:        req.Name,
		OwnerType:   ownerType,
		Code:        req.Code,
		UserID:      req.UserID,
		GroupID:     req.GroupID,
		Type:        req.Type,
		CategoryID:  req.CategoryID,
		Amount:      req.Amount,
		CreatedBy:   userID,
	}
}
