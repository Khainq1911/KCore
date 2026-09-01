package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/institution/domain"
)

func ToInstitutionResponse(institution *models.Institution) *domain.InstitutionResponseDTO {
	if institution == nil {
		return nil
	}
	return &domain.InstitutionResponseDTO{
		ID:        institution.ID,
		Name:      institution.Name,
		ShortName: institution.ShortName,
		BankCode:  institution.BankCode,
		LogoURL:   institution.LogoURL,
		Country:   institution.Country,
		Website:   institution.Website,
		IsActive:  institution.IsActive,
		CreatedAt: institution.CreatedAt,
		UpdatedAt: institution.UpdatedAt,
	}
}

func ToInstitutionResponseList(institutions []models.Institution) []domain.InstitutionResponseDTO {
	var list []domain.InstitutionResponseDTO
	for _, inst := range institutions {
		list = append(list, *ToInstitutionResponse(&inst))
	}
	if list == nil {
		return []domain.InstitutionResponseDTO{}
	}
	return list
}

func ToInstitution(req *domain.CreateInstitutionRequestDTO) *models.Institution {
	isActive := true
	if req.IsActive != nil {
		isActive = *req.IsActive
	}

	return &models.Institution{
		Name:      req.Name,
		ShortName: req.ShortName,
		BankCode:  req.BankCode,
		LogoURL:   req.LogoURL,
		Country:   req.Country,
		Website:   req.Website,
		IsActive:  isActive,
	}
}
