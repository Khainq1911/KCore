package usecase

import (
	"context"
	"personal-life/internal/modules/group_member/domain"
	"personal-life/internal/modules/group_member/mapper"

	"github.com/google/uuid"
)

type groupMemberUsecase struct {
	memberRepo domain.GroupMemberRepository
}

func NewGroupMemberUsecase(memberRepo domain.GroupMemberRepository) domain.GroupMemberUsecase {
	return &groupMemberUsecase{
		memberRepo: memberRepo,
	}
}

func (u *groupMemberUsecase) CreateGroupMember(ctx context.Context, req *domain.CreateGroupMemberRequestDTO) (*domain.GroupMemberResponseDTO, error) {
	member := mapper.ToGroupMember(req)
	err := u.memberRepo.Create(ctx, member)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupMemberResponse(member), nil
}

func (u *groupMemberUsecase) GetGroupMemberByID(ctx context.Context, id uuid.UUID) (*domain.GroupMemberResponseDTO, error) {
	member, err := u.memberRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupMemberResponse(member), nil
}

func (u *groupMemberUsecase) GetAllGroupMembers(ctx context.Context, filter *domain.GroupMemberFilterDTO) (*domain.PaginatedGroupMemberResponseDTO, error) {
	members, total, err := u.memberRepo.GetAll(ctx, filter)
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

	return &domain.PaginatedGroupMemberResponseDTO{
		Data:  mapper.ToGroupMemberResponseList(members),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *groupMemberUsecase) UpdateGroupMember(ctx context.Context, id uuid.UUID, req *domain.UpdateGroupMemberRequestDTO) (*domain.GroupMemberResponseDTO, error) {
	member, err := u.memberRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Role != "" {
		member.Role = req.Role
	}
	if req.Status != "" {
		member.Status = req.Status
	}

	err = u.memberRepo.Update(ctx, member)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupMemberResponse(member), nil
}

func (u *groupMemberUsecase) DeleteGroupMember(ctx context.Context, id uuid.UUID) error {
	return u.memberRepo.Delete(ctx, id)
}
