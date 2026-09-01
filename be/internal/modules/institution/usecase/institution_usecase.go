package usecase

import (
	"context"
	"personal-life/internal/modules/institution/domain"
	"personal-life/internal/modules/institution/mapper"

	"github.com/google/uuid"
)

type institutionUsecase struct {
	institutionRepo domain.InstitutionRepository
}

func NewInstitutionUsecase(institutionRepo domain.InstitutionRepository) domain.InstitutionUsecase {
	return &institutionUsecase{
		institutionRepo: institutionRepo,
	}
}

func (u *institutionUsecase) CreateInstitution(ctx context.Context, req *domain.CreateInstitutionRequestDTO) (*domain.InstitutionResponseDTO, error) {
	institution := mapper.ToInstitution(req)

	if err := u.institutionRepo.Create(ctx, institution); err != nil {
		return nil, err
	}

	return mapper.ToInstitutionResponse(institution), nil
}

func (u *institutionUsecase) GetInstitutionByID(ctx context.Context, id uuid.UUID) (*domain.InstitutionResponseDTO, error) {
	institution, err := u.institutionRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToInstitutionResponse(institution), nil
}

func (u *institutionUsecase) GetAllInstitutions(ctx context.Context, filter *domain.InstitutionFilterDTO) (*domain.PaginatedInstitutionResponseDTO, error) {
	institutions, total, err := u.institutionRepo.GetAll(ctx, filter)
	if err != nil {
		return nil, err
	}

	page := 1
	limit := 10
	if filter != nil {
		if filter.Page > 0 {
			page = filter.Page
		}
		if filter.Limit > 0 {
			limit = filter.Limit
		}
	}

	return &domain.PaginatedInstitutionResponseDTO{
		Items: mapper.ToInstitutionResponseList(institutions),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *institutionUsecase) UpdateInstitution(ctx context.Context, id uuid.UUID, req *domain.UpdateInstitutionRequestDTO) (*domain.InstitutionResponseDTO, error) {
	existing, err := u.institutionRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		existing.Name = req.Name
	}
	if req.ShortName != "" {
		existing.ShortName = req.ShortName
	}
	if req.BankCode != "" {
		existing.BankCode = req.BankCode
	}
	if req.LogoURL != "" {
		existing.LogoURL = req.LogoURL
	}
	if req.Country != "" {
		existing.Country = req.Country
	}
	if req.Website != "" {
		existing.Website = req.Website
	}
	if req.IsActive != nil {
		existing.IsActive = *req.IsActive
	}

	if err := u.institutionRepo.Update(ctx, existing); err != nil {
		return nil, err
	}

	return mapper.ToInstitutionResponse(existing), nil
}

func (u *institutionUsecase) DeleteInstitution(ctx context.Context, id uuid.UUID) error {
	_, err := u.institutionRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	return u.institutionRepo.Delete(ctx, id)
}
