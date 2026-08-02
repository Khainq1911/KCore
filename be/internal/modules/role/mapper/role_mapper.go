package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/role/domain"
)

func ToRoleResponse(role *models.Role) *domain.RoleResponseDTO {
	if role == nil {
		return nil
	}
	return &domain.RoleResponseDTO{
		ID:        role.ID,
		Code:      role.Code,
		Name:      role.Name,
		Status:    role.Status,
		CreatedAt: role.CreatedAt,
		UpdatedAt: role.UpdatedAt,
	}
}

func ToRoleResponseList(roles []models.Role) []domain.RoleResponseDTO {
	var list []domain.RoleResponseDTO
	for _, r := range roles {
		list = append(list, *ToRoleResponse(&r))
	}
	if list == nil {
		return []domain.RoleResponseDTO{}
	}
	return list
}

func ToRole(req *domain.CreateRoleRequestDTO) *models.Role {
	status := "active"
	if req.Status != "" {
		status = req.Status
	}
	return &models.Role{
		Code:   req.Code,
		Name:   req.Name,
		Status: status,
	}
}
