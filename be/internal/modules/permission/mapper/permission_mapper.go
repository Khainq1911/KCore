package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/permission/domain"
)

func ToPermissionResponse(permission *models.Permission) *domain.PermissionResponseDTO {
	if permission == nil {
		return nil
	}
	return &domain.PermissionResponseDTO{
		ID:        permission.ID,
		Code:      permission.Code,
		Name:      permission.Name,
		Path:      permission.Path,
		Method:    permission.Method,
		Status:    permission.Status,
		CreatedAt: permission.CreatedAt,
		UpdatedAt: permission.UpdatedAt,
	}
}

func ToPermissionResponseList(permissions []models.Permission) []domain.PermissionResponseDTO {
	var list []domain.PermissionResponseDTO
	for _, p := range permissions {
		list = append(list, *ToPermissionResponse(&p))
	}
	if list == nil {
		return []domain.PermissionResponseDTO{}
	}
	return list
}

func ToPermission(req *domain.CreatePermissionRequestDTO) *models.Permission {
	status := "active"
	if req.Status != "" {
		status = req.Status
	}
	return &models.Permission{
		Code:   req.Code,
		Name:   req.Name,
		Path:   req.Path,
		Method: req.Method,
		Status: status,
	}
}
