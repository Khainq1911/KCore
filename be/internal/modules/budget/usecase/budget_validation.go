package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

func validateOwnerType(ownerType models.OwnerType) error {
	switch ownerType {
	case models.OwnerTypeUser, models.OwnerTypeGroup:
		return nil
	default:
		return errors.New("invalid owner_type, allowed values: 'user', 'group'")
	}
}

func validateStatus(status models.Status) error {
	if status == "" {
		return nil
	}
	switch status {
	case models.StatusActive, models.StatusInactive:
		return nil
	default:
		return errors.New("invalid status, allowed values: 'active', 'inactive'")
	}
}

func validatePeriodType(periodType models.PeriodType) error {
	switch periodType {
	case models.PeriodTypeWeekly, models.PeriodTypeMonthly, models.PeriodTypeQuarterly, models.PeriodTypeYearly, models.PeriodTypeCustom:
		return nil
	default:
		return errors.New("invalid period_type, allowed values: 'weekly', 'monthly', 'quarterly', 'yearly', 'custom'")
	}
}

func validateScopeType(scopeType models.ScopeType) error {
	switch scopeType {
	case models.ScopeTypeAll, models.ScopeTypeCategories:
		return nil
	default:
		return errors.New("invalid scope_type, allowed values: 'all', 'categories'")
	}
}

func validateAlertThreshold(threshold int16) error {
	if threshold < 0 || threshold > 100 {
		return errors.New("alert_threshold must be between 0 and 100")
	}
	return nil
}

func validateAmountLimit(amount int64) error {
	if amount <= 0 {
		return errors.New("amount_limit must be greater than 0")
	}
	return nil
}

func validateDateRange(startDate, endDate time.Time) error {
	if endDate.Before(startDate) {
		return errors.New("end_date cannot be before start_date")
	}
	return nil
}

func (u *budgetUsecase) validateCategories(ctx context.Context, categoryIDs []uuid.UUID, ownerType models.OwnerType, groupID *uuid.UUID, currentUserID uuid.UUID) error {
	for _, catID := range categoryIDs {
		cat, err := u.categoryRepo.GetByID(ctx, catID)
		if err != nil || cat == nil {
			return errors.New("one or more selected categories not found")
		}
		if ownerType == models.OwnerTypeGroup {
			if cat.OwnerType != models.OwnerTypeGroup || cat.GroupID == nil || groupID == nil || *cat.GroupID != *groupID {
				return errors.New("selected category does not belong to this group")
			}
		} else {
			if cat.OwnerType != models.OwnerTypeUser || (cat.UserID != nil && *cat.UserID != currentUserID && cat.CreatedBy != currentUserID) {
				return errors.New("selected category does not belong to your personal account")
			}
		}
	}
	return nil
}
