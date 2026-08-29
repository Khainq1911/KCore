package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"personal-life/internal/modules/category/domain"
	"personal-life/internal/modules/category/mapper"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"

	"github.com/google/uuid"
)

type categoryUsecase struct {
	categoryRepo    domain.CategoryRepository
	groupMemberRepo groupMemberDomain.GroupMemberRepository
}

func NewCategoryUsecase(categoryRepo domain.CategoryRepository, groupMemberRepo groupMemberDomain.GroupMemberRepository) domain.CategoryUsecase {
	return &categoryUsecase{
		categoryRepo:    categoryRepo,
		groupMemberRepo: groupMemberRepo,
	}
}

func (u *categoryUsecase) CreateCategory(ctx context.Context, req *domain.CreateCategoryRequestDTO, currentUserID uuid.UUID) (*domain.CategoryResponseDTO, error) {
	if req.OwnerType == models.OwnerTypeGroup {
		if req.GroupID == nil {
			return nil, errors.New("group_id is required for group categories")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *req.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
		req.UserID = nil
	} else {
		req.OwnerType = models.OwnerTypeUser
		req.UserID = &currentUserID
		req.GroupID = nil
	}

	category := mapper.ToCategory(req, currentUserID)
	err := u.categoryRepo.Create(ctx, category)
	if err != nil {
		return nil, err
	}
	return mapper.ToCategoryResponse(category), nil
}

func (u *categoryUsecase) GetCategoryByID(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) (*domain.CategoryResponseDTO, error) {
	category, err := u.categoryRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	switch category.OwnerType {
	case models.OwnerTypeUser:
		if (category.UserID != nil && *category.UserID != currentUserID) && category.CreatedBy != currentUserID {
			return nil, errors.New("access denied to this category")
		}
	case models.OwnerTypeGroup:
		if category.GroupID != nil {
			member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *category.GroupID, currentUserID)
			if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
				return nil, errors.New("access denied to this group category")
			}
		}
	}

	return mapper.ToCategoryResponse(category), nil
}

func (u *categoryUsecase) GetAllCategories(ctx context.Context, filter *domain.CategoryFilterDTO, currentUserID uuid.UUID) (*domain.PaginatedCategoryResponseDTO, error) {
	if filter != nil && filter.GroupID != "" {
		groupUUID, err := uuid.Parse(filter.GroupID)
		if err != nil {
			return nil, errors.New("invalid group_id")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, groupUUID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}

	categories, total, err := u.categoryRepo.GetAll(ctx, filter, currentUserID)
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

	return &domain.PaginatedCategoryResponseDTO{
		Items: mapper.ToCategoryResponseList(categories),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *categoryUsecase) UpdateCategory(ctx context.Context, id uuid.UUID, req *domain.UpdateCategoryRequestDTO, currentUserID uuid.UUID) (*domain.CategoryResponseDTO, error) {
	category, err := u.categoryRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Permission checks
	switch category.OwnerType {
	case models.OwnerTypeUser:
		if (category.UserID != nil && *category.UserID != currentUserID) && category.CreatedBy != currentUserID {
			return nil, errors.New("only category owner can update this category")
		}
	case models.OwnerTypeGroup:
		// In group, every active member can update category
		if category.GroupID == nil {
			return nil, errors.New("invalid group category")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *category.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive {
			return nil, errors.New("you are not an active member of this group")
		}
	}

	// Code cannot be updated - only update name, status, description, type
	if req.Name != "" {
		category.Name = req.Name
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

func (u *categoryUsecase) DeleteCategory(ctx context.Context, id uuid.UUID, currentUserID uuid.UUID) error {
	category, err := u.categoryRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	// Permission checks:
	// For user categories: only owner can delete
	// For group categories: only group owner can delete
	switch category.OwnerType {
	case models.OwnerTypeUser:
		if (category.UserID != nil && *category.UserID != currentUserID) && category.CreatedBy != currentUserID {
			return errors.New("only category owner can delete this category")
		}
	case models.OwnerTypeGroup:
		if category.GroupID == nil {
			return errors.New("invalid group category")
		}
		member, err := u.groupMemberRepo.GetMemberByGroupAndUser(ctx, *category.GroupID, currentUserID)
		if err != nil || member == nil || member.Status != models.GroupMemberStatusActive || member.Role != models.GroupRoleOwner {
			return errors.New("only group owner can delete group categories")
		}
	}

	return u.categoryRepo.Delete(ctx, id)
}
