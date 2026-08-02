package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/user/domain"
)

func ToUserResponse(user *models.User) *domain.UserResponseDTO {
	if user == nil {
		return nil
	}
	return &domain.UserResponseDTO{
		ID:        user.ID,
		Name:      user.Name,
		Phone:     user.Phone,
		Email:     user.Email,
		Status:    user.Status,
		CreatedAt: user.CreatedAt,
		UpdatedAt: user.UpdatedAt,
	}
}

func ToUserResponseList(users []models.User) []domain.UserResponseDTO {
	var list []domain.UserResponseDTO
	for _, u := range users {
		list = append(list, *ToUserResponse(&u))
	}
	if list == nil {
		return []domain.UserResponseDTO{}
	}
	return list
}

func ToUser(req *domain.CreateUserRequestDTO) *models.User {
	status := "active"
	if req.Status != "" {
		status = req.Status
	}
	return &models.User{
		Name:     req.Name,
		Phone:    req.Phone,
		Email:    req.Email,
		Password: req.Password,
		Status:   status,
	}
}
