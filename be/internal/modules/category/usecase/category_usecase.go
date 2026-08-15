package usecase

import (
	"context"
	"personal-life/internal/modules/category/domain"
	"personal-life/internal/modules/category/mapper"

	"github.com/google/uuid"
)

type categoryUsecase struct {
	categoryRepo domain.CategoryRepository
}

func NewCategoryUsecase(categoryRepo domain.CategoryRepository) domain.CategoryUsecase {
	return &categoryUsecase{
		categoryRepo: categoryRepo,
	}
}

func (u *categoryUsecase) CreateCategory(ctx context.Context, req *domain.CreateCategoryRequestDTO, userID uuid.UUID) (*domain.CategoryResponseDTO, error) {
	category := mapper.ToCategory(req, userID)
	err := u.categoryRepo.Create(ctx, category)
	if err != nil {
		return nil, err
	}
	return mapper.ToCategoryResponse(category), nil
}

func (u *categoryUsecase) GetCategoryByID(ctx context.Context, id uuid.UUID) (*domain.CategoryResponseDTO, error) {
	category, err := u.categoryRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToCategoryResponse(category), nil
}

func (u *categoryUsecase) GetAllCategories(ctx context.Context) ([]domain.CategoryResponseDTO, error) {
	categories, err := u.categoryRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	return mapper.ToCategoryResponseList(categories), nil
}

func (u *categoryUsecase) UpdateCategory(ctx context.Context, id uuid.UUID, req *domain.UpdateCategoryRequestDTO) (*domain.CategoryResponseDTO, error) {
	category, err := u.categoryRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		category.Name = req.Name
	}
	if req.Code != "" {
		category.Code = req.Code
	}
	if req.Status != "" {
		category.Status = req.Status
	}
	if req.Description != "" {
		category.Description = req.Description
	}
	if req.Type != "" {
		category.Type = req.Type
	}

	err = u.categoryRepo.Update(ctx, category)
	if err != nil {
		return nil, err
	}
	return mapper.ToCategoryResponse(category), nil
}

func (u *categoryUsecase) DeleteCategory(ctx context.Context, id uuid.UUID) error {
	return u.categoryRepo.Delete(ctx, id)
}
