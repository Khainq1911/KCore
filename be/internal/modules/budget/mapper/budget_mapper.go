package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/budget/domain"
	"time"

	"github.com/google/uuid"
)

const DateFormat = "2006-01-02"

func ParseDate(dateStr string) (time.Time, error) {
	if dateStr == "" {
		return time.Time{}, nil
	}
	t, err := time.Parse(DateFormat, dateStr)
	if err == nil {
		return t, nil
	}
	return time.Parse(time.RFC3339, dateStr)
}

func FormatDate(t time.Time) string {
	if t.IsZero() {
		return ""
	}
	return t.Format(DateFormat)
}

func ToBudget(req *domain.CreateBudgetRequestDTO, currentUserID uuid.UUID) (*models.Budget, error) {
	startDate, err := ParseDate(req.StartDate)
	if err != nil {
		return nil, err
	}
	endDate, err := ParseDate(req.EndDate)
	if err != nil {
		return nil, err
	}

	status := req.Status
	if status == "" {
		status = models.StatusActive
	}

	alertEnabled := false
	if req.AlertEnabled != nil {
		alertEnabled = *req.AlertEnabled
	}

	var alertThreshold int16 = 80
	if req.AlertThreshold != nil {
		alertThreshold = *req.AlertThreshold
	}

	currency := "VND"
	if req.Currency != "" {
		currency = req.Currency
	}

	isRecurring := false
	if req.IsRecurring != nil {
		isRecurring = *req.IsRecurring
	}

	return &models.Budget{
		Code:           req.Code,
		Name:           req.Name,
		Icon:           req.Icon,
		OwnerType:      req.OwnerType,
		UserID:         req.UserID,
		GroupID:        req.GroupID,
		Status:         status,
		Description:    req.Description,
		AmountLimit:    req.AmountLimit,
		Currency:       currency,
		PeriodType:     req.PeriodType,
		IsRecurring:    isRecurring,
		StartDate:      startDate,
		EndDate:        endDate,
		ScopeType:      req.ScopeType,
		AlertEnabled:   alertEnabled,
		AlertThreshold: alertThreshold,
		CreatedBy:      currentUserID,
	}, nil
}

func ToBudgetResponse(budget *models.Budget) *domain.BudgetResponseDTO {
	if budget == nil {
		return nil
	}

	categories := make([]domain.CategorySummaryDTO, 0, len(budget.Categories))
	for _, c := range budget.Categories {
		categories = append(categories, domain.CategorySummaryDTO{
			ID:   c.ID,
			Name: c.Name,
			Code: c.Code,
		})
	}

	creatorName := ""
	if budget.Creator.Name != "" {
		creatorName = budget.Creator.Name
	} else if budget.Creator.Email != "" {
		creatorName = budget.Creator.Email
	}

	return &domain.BudgetResponseDTO{
		ID:             budget.ID,
		Code:           budget.Code,
		Name:           budget.Name,
		Icon:           budget.Icon,
		OwnerType:      budget.OwnerType,
		UserID:         budget.UserID,
		GroupID:        budget.GroupID,
		Status:         budget.Status,
		Description:    budget.Description,
		AmountLimit:    budget.AmountLimit,
		Currency:       budget.Currency,
		PeriodType:     budget.PeriodType,
		IsRecurring:    budget.IsRecurring,
		StartDate:      FormatDate(budget.StartDate),
		EndDate:        FormatDate(budget.EndDate),
		ScopeType:      budget.ScopeType,
		AlertEnabled:   budget.AlertEnabled,
		AlertThreshold: budget.AlertThreshold,
		Categories:     categories,
		CreatedBy:      budget.CreatedBy,
		CreatorName:    creatorName,
		CreatedAt:      budget.CreatedAt,
		UpdatedAt:      budget.UpdatedAt,
	}
}

func ToBudgetResponseList(budgets []models.Budget) []domain.BudgetResponseDTO {
	result := make([]domain.BudgetResponseDTO, 0, len(budgets))
	for _, b := range budgets {
		res := ToBudgetResponse(&b)
		if res != nil {
			result = append(result, *res)
		}
	}
	return result
}

func ToBudgetTransactionItemDTO(tx *models.Transaction) *domain.BudgetTransactionItemDTO {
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

	transactionDate := ""
	if !tx.TransactionDate.IsZero() {
		transactionDate = tx.TransactionDate.Format(DateFormat)
	}

	return &domain.BudgetTransactionItemDTO{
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
		TransactionDate: transactionDate,
		CreatedBy:       tx.CreatedBy,
		CreatedAt:       tx.CreatedAt,
		UpdatedAt:       tx.UpdatedAt,
	}
}

func ToBudgetTransactionItemList(transactions []models.Transaction) []domain.BudgetTransactionItemDTO {
	list := make([]domain.BudgetTransactionItemDTO, 0, len(transactions))
	for _, tx := range transactions {
		item := ToBudgetTransactionItemDTO(&tx)
		if item != nil {
			list = append(list, *item)
		}
	}
	return list
}
