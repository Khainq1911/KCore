package usecase

import (
	"context"
	"personal-life/internal/modules/group/domain"
	"personal-life/internal/modules/group/mapper"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type groupUsecase struct {
	groupRepo     domain.GroupRepository
	groupEnforcer *casbin.Enforcer
}

func NewGroupUsecase(groupRepo domain.GroupRepository, groupEnforcer *casbin.Enforcer) domain.GroupUsecase {
	return &groupUsecase{
		groupRepo:     groupRepo,
		groupEnforcer: groupEnforcer,
	}
}

func (u *groupUsecase) CreateGroup(ctx context.Context, req *domain.CreateGroupRequestDTO, userID uuid.UUID) (*domain.GroupResponseDTO, error) {
	group := mapper.ToGroup(req, userID)
	err := u.groupRepo.Create(ctx, group)
	if err != nil {
		return nil, err
	}

	// Add the grouping policy to Casbin for the creator (owner)
	_, err = u.groupEnforcer.AddGroupingPolicy(userID.String(), "owner", group.ID.String())
	if err != nil {
		// Log the error but don't fail the request completely since the group is already created
		// In a production system, you might want a saga or retry mechanism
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

func (u *groupUsecase) GetAllGroups(ctx context.Context, filter *domain.GroupFilterDTO) (*domain.PaginatedGroupResponseDTO, error) {
	groups, total, err := u.groupRepo.GetAll(ctx, filter)
	if err != nil {
		return nil, err
	}
	return &domain.PaginatedGroupResponseDTO{
		Data:  mapper.ToGroupResponseList(groups),
		Total: total,
		Page:  filter.Page,
		Limit: filter.Limit,
	}, nil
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
