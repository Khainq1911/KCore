package usecase

import (
	"context"
	"personal-life/internal/modules/group/domain"
	"personal-life/internal/modules/group/mapper"

	"github.com/google/uuid"
)

type groupUsecase struct {
	groupRepo domain.GroupRepository
}

func NewGroupUsecase(groupRepo domain.GroupRepository) domain.GroupUsecase {
	return &groupUsecase{
		groupRepo: groupRepo,
	}
}

func (u *groupUsecase) CreateGroup(ctx context.Context, req *domain.CreateGroupRequestDTO, userID uuid.UUID) (*domain.GroupResponseDTO, error) {
	group := mapper.ToGroup(req, userID)
	err := u.groupRepo.Create(ctx, group)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupResponse(group), nil
}

func (u *groupUsecase) GetGroupByID(ctx context.Context, id uuid.UUID) (*domain.GroupResponseDTO, error) {
	group, err := u.groupRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupResponse(group), nil
}

func (u *groupUsecase) GetAllGroups(ctx context.Context) ([]domain.GroupResponseDTO, error) {
	groups, err := u.groupRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupResponseList(groups), nil
}

func (u *groupUsecase) UpdateGroup(ctx context.Context, id uuid.UUID, req *domain.UpdateGroupRequestDTO) (*domain.GroupResponseDTO, error) {
	group, err := u.groupRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		group.Name = req.Name
	}
	if req.Code != "" {
		group.Code = req.Code
	}
	if req.Status != "" {
		group.Status = req.Status
	}
	if req.Description != "" {
		group.Description = req.Description
	}

	err = u.groupRepo.Update(ctx, group)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupResponse(group), nil
}

func (u *groupUsecase) DeleteGroup(ctx context.Context, id uuid.UUID) error {
	return u.groupRepo.Delete(ctx, id)
}
