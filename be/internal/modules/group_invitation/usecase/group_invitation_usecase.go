package usecase

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/group_invitation/domain"
	"personal-life/internal/modules/group_invitation/mapper"
	memberDomain "personal-life/internal/modules/group_member/domain"

	"github.com/google/uuid"
)

type groupInvitationUsecase struct {
	invitationRepo domain.GroupInvitationRepository
	memberRepo     memberDomain.GroupMemberRepository
}

func NewGroupInvitationUsecase(invitationRepo domain.GroupInvitationRepository, memberRepo memberDomain.GroupMemberRepository) domain.GroupInvitationUsecase {
	return &groupInvitationUsecase{
		invitationRepo: invitationRepo,
		memberRepo:     memberRepo,
	}
}

func (u *groupInvitationUsecase) CreateGroupInvitation(ctx context.Context, req *domain.CreateGroupInvitationRequestDTO, inviterID uuid.UUID) (*domain.GroupInvitationResponseDTO, error) {
	invitation := mapper.ToGroupInvitation(req, inviterID)
	err := u.invitationRepo.Create(ctx, invitation)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupInvitationResponse(invitation), nil
}

func (u *groupInvitationUsecase) GetGroupInvitationByID(ctx context.Context, id uuid.UUID) (*domain.GroupInvitationResponseDTO, error) {
	invitation, err := u.invitationRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupInvitationResponse(invitation), nil
}

func (u *groupInvitationUsecase) GetAllGroupInvitations(ctx context.Context, filter *domain.GroupInvitationFilterDTO) (*domain.PaginatedGroupInvitationResponseDTO, error) {
	invitations, total, err := u.invitationRepo.GetAll(ctx, filter)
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

	return &domain.PaginatedGroupInvitationResponseDTO{
		Data:  mapper.ToGroupInvitationResponseList(invitations),
		Total: total,
		Page:  page,
		Limit: limit,
	}, nil
}

func (u *groupInvitationUsecase) UpdateGroupInvitation(ctx context.Context, id uuid.UUID, req *domain.UpdateGroupInvitationRequestDTO) (*domain.GroupInvitationResponseDTO, error) {
	invitation, err := u.invitationRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Status != "" {
		invitation.Status = req.Status
	}
	if req.ExpiresAt != nil {
		invitation.ExpiresAt = req.ExpiresAt
	}

	err = u.invitationRepo.Update(ctx, invitation)
	if err != nil {
		return nil, err
	}

	if req.Status == models.InvitationStatusAccepted {
		newMember := &models.GroupMember{
			GroupID: invitation.GroupID,
			UserID:  invitation.InvitedUserID,
			Role:    models.GroupRoleMember,
			Status:  models.GroupMemberStatusActive,
		}
		// Ignore error if member already exists
		_ = u.memberRepo.Create(ctx, newMember)
	}

	return mapper.ToGroupInvitationResponse(invitation), nil
}

func (u *groupInvitationUsecase) DeleteGroupInvitation(ctx context.Context, id uuid.UUID) error {
	return u.invitationRepo.Delete(ctx, id)
}
