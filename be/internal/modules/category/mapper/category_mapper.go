package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/category/domain"

	"github.com/google/uuid"
)

func ToCategoryResponse(category *models.Category) *domain.CategoryResponseDTO {
	creatorName := ""
	if category.Creator.Name != "" {
		creatorName = category.Creator.Name
	} else if category.Creator.Email != "" {
		creatorName = category.Creator.Email
	}
	return &domain.CategoryResponseDTO{
		ID:          category.ID,
		OwnerType:   category.OwnerType,
		UserID:      category.UserID,
		GroupID:     category.GroupID,
		Name:        category.Name,
		Code:        category.Code,
		Status:      category.Status,
		Description: category.Description,
		CreatedBy:   category.CreatedBy,
		CreatorName: creatorName,
		CreatedAt:   category.CreatedAt,
		UpdatedAt:   category.UpdatedAt,
	}
}

func ToCategoryResponseList(categories []models.Category) []domain.CategoryResponseDTO {
	var list []domain.CategoryResponseDTO
	for _, c := range categories {
		list = append(list, *ToCategoryResponse(&c))
	}
	if list == nil {
		return []domain.CategoryResponseDTO{}
	}
	return list
}

func ToCategory(req *domain.CreateCategoryRequestDTO, userID uuid.UUID) *models.Category {
	status := models.StatusActive
	if req.Status != "" {
		status = req.Status
	}

	ownerType := models.OwnerTypeUser
	if req.OwnerType != "" {
		ownerType = req.OwnerType
	}

	return &models.Category{
		OwnerType:   ownerType,
		UserID:      req.UserID,
		GroupID:     req.GroupID,
		Name:        req.Name,
		Code:        req.Code,
		Status:      status,
		Description: req.Description,
		CreatedBy:   userID,
	}
}
