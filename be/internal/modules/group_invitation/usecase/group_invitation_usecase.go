package usecase

import (
	"context"
	"personal-life/internal/modules/group_invitation/domain"
	"personal-life/internal/modules/group_invitation/mapper"

	"github.com/google/uuid"
)

type groupInvitationUsecase struct {
	invitationRepo domain.GroupInvitationRepository
}

func NewGroupInvitationUsecase(invitationRepo domain.GroupInvitationRepository) domain.GroupInvitationUsecase {
	return &groupInvitationUsecase{
		invitationRepo: invitationRepo,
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

func (u *groupInvitationUsecase) GetAllGroupInvitations(ctx context.Context) ([]domain.GroupInvitationResponseDTO, error) {
	invitations, err := u.invitationRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	return mapper.ToGroupInvitationResponseList(invitations), nil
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
	return mapper.ToGroupInvitationResponse(invitation), nil
}

func (u *groupInvitationUsecase) DeleteGroupInvitation(ctx context.Context, id uuid.UUID) error {
	return u.invitationRepo.Delete(ctx, id)
}
