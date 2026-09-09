package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/transaction/domain"
	"strings"
	"time"

	"github.com/google/uuid"
)

const dateFormat = "2006-01-02"

func parseDate(s string) time.Time {
	if s == "" {
		return time.Now()
	}
	t, err := time.Parse(dateFormat, s)
	if err != nil {
		return time.Now()
	}
	return t
}

func formatDate(t time.Time) string {
	if t.IsZero() {
		return ""
	}
	return t.Format(dateFormat)
}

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

	creatorName := ""
	if tx.Creator.Name != "" {
		creatorName = tx.Creator.Name
	} else if tx.Creator.Email != "" {
		creatorName = tx.Creator.Email
	}
	documents := make([]domain.DocumentResponseDTO, 0, len(tx.Documents))
	for _, d := range tx.Documents {
		documents = append(documents, domain.DocumentResponseDTO{
			ID: d.ID, ObjectName: d.ObjectName, URL: d.Link, FileName: d.Name,
			Size: d.FileSize, ContentType: d.Description,
		})
	}

	return &domain.TransactionResponseDTO{
		ID:              tx.ID,
		Status:          tx.Status,
		Description:     tx.Description,
		Name:            tx.Name,
		OwnerType:       tx.OwnerType,
		Code:            tx.Code,
		UserID:          tx.UserID,
		GroupID:         tx.GroupID,
		AccountID:       tx.AccountID,
		CardID:          tx.CardID,
		Type:            tx.Type,
		CategoryID:      tx.CategoryID,
		Category:        categorySummary,
		Amount:          tx.Amount,
		Currency:        tx.Currency,
		TransactionDate: formatDate(tx.TransactionDate),
		CreatedBy:       tx.CreatedBy,
		CreatorName:     creatorName,
		CreatedAt:       tx.CreatedAt,
		UpdatedAt:       tx.UpdatedAt,
		Documents:       documents,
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
	status := models.TransactionStatusCompleted
	if req.Status != "" {
		status = req.Status
	}

	ownerType := models.OwnerTypeUser
	if req.OwnerType != "" {
		ownerType = req.OwnerType
	}

	currency := "VND"
	if req.Currency != "" {
		currency = req.Currency
	}

	code := strings.TrimSpace(req.Code)
	if code == "" {
		code = models.GenerateTransactionCode()
	}

	var categoryID *uuid.UUID
	if req.CategoryID != nil && *req.CategoryID != uuid.Nil {
		categoryID = req.CategoryID
	}

	return &models.Transaction{
		ID:              uuid.New(),
		Status:          status,
		Description:     req.Description,
		Name:            req.Name,
		OwnerType:       ownerType,
		Code:            code,
		UserID:          req.UserID,
		GroupID:         req.GroupID,
		AccountID:       &req.AccountID,
		CardID:          req.CardID,
		Type:            req.Type,
		CategoryID:      categoryID,
		Amount:          req.Amount,
		Currency:        currency,
		TransactionDate: parseDate(req.TransactionDate),
		CreatedBy:       userID,
	}
}
