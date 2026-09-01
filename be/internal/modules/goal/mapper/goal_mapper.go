package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/goal/domain"
	"time"

	"github.com/google/uuid"
)

const dateFormat = "2006-01-02"

func parseDate(s string) (time.Time, error) {
	return time.Parse(dateFormat, s)
}

func formatDate(t time.Time) string {
	if t.IsZero() {
		return ""
	}
	return t.Format(dateFormat)
}

func ToGoalResponse(g *models.Goal) *domain.GoalResponseDTO {
	if g == nil {
		return nil
	}
	return &domain.GoalResponseDTO{
		ID:            g.ID,
		OwnerType:     g.OwnerType,
		UserID:        g.UserID,
		GroupID:       g.GroupID,
		Code:          g.Code,
		Name:          g.Name,
		Icon:          g.Icon,
		Color:         g.Color,
		Status:        g.Status,
		Description:   g.Description,
		TargetAmount:  g.TargetAmount,
		CurrentAmount: g.CurrentAmount,
		Currency:      g.Currency,
		StartDate:     formatDate(g.StartDate),
		EndDate:       formatDate(g.EndDate),
		CompletedAt:   g.CompletedAt,
		CancelledAt:   g.CancelledAt,
		CreatedBy:     g.CreatedBy,
		CreatedAt:     g.CreatedAt,
		UpdatedAt:     g.UpdatedAt,
	}
}

func ToGoalResponseList(goals []models.Goal) []domain.GoalResponseDTO {
	result := make([]domain.GoalResponseDTO, 0, len(goals))
	for _, g := range goals {
		r := ToGoalResponse(&g)
		if r != nil {
			result = append(result, *r)
		}
	}
	return result
}

func ToGoal(req *domain.CreateGoalRequestDTO, currentUserID uuid.UUID) (*models.Goal, error) {
	startDate, err := parseDate(req.StartDate)
	if err != nil {
		return nil, err
	}
	endDate, err := parseDate(req.EndDate)
	if err != nil {
		return nil, err
	}

	ownerType := models.OwnerTypeUser
	if req.OwnerType != "" {
		ownerType = req.OwnerType
	}

	currency := "VND"
	if req.Currency != "" {
		currency = req.Currency
	}

	return &models.Goal{
		OwnerType:    ownerType,
		UserID:       req.UserID,
		GroupID:      req.GroupID,
		Code:         req.Code,
		Name:         req.Name,
		Icon:         req.Icon,
		Color:        req.Color,
		Description:  req.Description,
		TargetAmount: req.TargetAmount,
		Currency:     currency,
		StartDate:    startDate,
		EndDate:      endDate,
		CreatedBy:    currentUserID,
	}, nil
}

func ToGoalTransactionResponse(gt *models.GoalTransaction) *domain.GoalTransactionResponseDTO {
	if gt == nil {
		return nil
	}
	return &domain.GoalTransactionResponseDTO{
		ID:              gt.ID,
		GoalID:          gt.GoalID,
		Type:            gt.Type,
		Amount:          gt.Amount,
		BalanceAfter:    gt.BalanceAfter,
		TransactionDate: formatDate(gt.TransactionDate),
		Note:            gt.Note,
		CreatedBy:       gt.CreatedBy,
		CreatedAt:       gt.CreatedAt,
	}
}

func ToGoalTransactionResponseList(txs []models.GoalTransaction) []domain.GoalTransactionResponseDTO {
	result := make([]domain.GoalTransactionResponseDTO, 0, len(txs))
	for _, gt := range txs {
		r := ToGoalTransactionResponse(&gt)
		if r != nil {
			result = append(result, *r)
		}
	}
	return result
}
