package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/group/domain"

	"github.com/google/uuid"
)

func ToGroupResponse(group *models.Group) *domain.GroupResponseDTO {
	if group == nil {
		return nil
	}
	return &domain.GroupResponseDTO{
		ID:           group.ID,
		Name:         group.Name,
		Code:         group.Code,
		Status:       group.Status,
		Description:  group.Description,
		Balance:      group.Balance,
		CreatedBy:    group.CreatedBy,
		CreatedAt:    group.CreatedAt,
		UpdatedAt:    group.UpdatedAt,
		TotalMembers: group.TotalMembers,
		Role:         group.CurrentUserRole,
	}
}

func ToGroupResponseList(groups []models.Group) []domain.GroupResponseDTO {
	var list []domain.GroupResponseDTO
	for _, g := range groups {
		list = append(list, *ToGroupResponse(&g))
	}
	if list == nil {
		return []domain.GroupResponseDTO{}
	}
	return list
}

func ToGroup(req *domain.CreateGroupRequestDTO, userID uuid.UUID) *models.Group {
	status := models.StatusActive
	if req.Status != "" {
		status = req.Status
	}

	return &models.Group{
		Name:        req.Name,
		Code:        req.Code,
		Status:      status,
		Description: req.Description,
		CreatedBy:   userID,
		Members: []models.GroupMember{
			{
				UserID: userID,
				Role:   models.GroupRoleOwner,
				Status: models.GroupMemberStatusActive,
			},
		},
	}
}
