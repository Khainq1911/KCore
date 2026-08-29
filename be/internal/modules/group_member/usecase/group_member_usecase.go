package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"personal-life/internal/modules/group_member/domain"
	"personal-life/internal/modules/group_member/mapper"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type groupMemberUsecase struct {
	memberRepo    domain.GroupMemberRepository
	groupEnforcer *casbin.Enforcer
}

func NewGroupMemberUsecase(memberRepo domain.GroupMemberRepository, groupEnforcer *casbin.Enforcer) domain.GroupMemberUsecase {
	return &groupMemberUsecase{
		memberRepo:    memberRepo,
		groupEnforcer: groupEnforcer,
	}
}

func (u *groupMemberUsecase) CreateGroupMember(ctx context.Context, req *domain.CreateGroupMemberRequestDTO) (*domain.GroupMemberResponseDTO, error) {
	member := mapper.ToGroupMember(req)
	err := u.memberRepo.Create(ctx, member)
	if err != nil {
		return nil, err
	}

	_, _ = u.groupEnforcer.AddGroupingPolicy(member.UserID.String(), string(member.Role), member.GroupID.String())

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
		Items: mapper.ToGroupMemberResponseList(members),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *groupMemberUsecase) UpdateGroupMember(ctx context.Context, id uuid.UUID, req *domain.UpdateGroupMemberRequestDTO, currentUserID uuid.UUID) (*domain.GroupMemberResponseDTO, error) {
	member, err := u.memberRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// Verify that current user is the owner of this group
	callerMembership, err := u.memberRepo.GetMemberByGroupAndUser(ctx, member.GroupID, currentUserID)
	if err != nil || callerMembership == nil || callerMembership.Role != models.GroupRoleOwner || callerMembership.Status != models.GroupMemberStatusActive {
		return nil, errors.New("only group owner can update group members")
	}

	oldRole := member.Role
	roleChanged := false

	if req.Role != "" && req.Role != member.Role {
		member.Role = req.Role
		roleChanged = true
	}
	if req.Status != "" {
		member.Status = req.Status
	}

	err = u.memberRepo.Update(ctx, member)
	if err != nil {
		return nil, err
	}

	if roleChanged {
		_, _ = u.groupEnforcer.RemoveGroupingPolicy(member.UserID.String(), string(oldRole), member.GroupID.String())
		_, _ = u.groupEnforcer.AddGroupingPolicy(member.UserID.String(), string(member.Role), member.GroupID.String())
	}

	return mapper.ToGroupMemberResponse(member), nil
}

func (u *groupMemberUsecase) DeleteGroupMember(ctx context.Context, id uuid.UUID) error {
	member, err := u.memberRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	err = u.memberRepo.Delete(ctx, id)
	if err != nil {
		return err
	}

	_, _ = u.groupEnforcer.RemoveGroupingPolicy(member.UserID.String(), string(member.Role), member.GroupID.String())
	return nil
}
