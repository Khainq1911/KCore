package usecase

import (
	"context"
	"errors"
	"log"
	"personal-life/internal/models"
	groupDomain "personal-life/internal/modules/group/domain"
	"personal-life/internal/modules/group_invitation/domain"
	"personal-life/internal/modules/group_invitation/mapper"
	memberDomain "personal-life/internal/modules/group_member/domain"
	userDomain "personal-life/internal/modules/user/domain"
	"personal-life/internal/shared/mail"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type groupInvitationUsecase struct {
	invitationRepo domain.GroupInvitationRepository
	memberRepo     memberDomain.GroupMemberRepository
	groupRepo      groupDomain.GroupRepository
	userRepo       userDomain.UserRepository
	groupEnforcer  *casbin.Enforcer
	mailService    *mail.Service
}

func NewGroupInvitationUsecase(invitationRepo domain.GroupInvitationRepository, memberRepo memberDomain.GroupMemberRepository, groupRepo groupDomain.GroupRepository, userRepo userDomain.UserRepository, groupEnforcer *casbin.Enforcer, mailService *mail.Service) domain.GroupInvitationUsecase {
	return &groupInvitationUsecase{
		invitationRepo: invitationRepo,
		memberRepo:     memberRepo,
		groupRepo:      groupRepo,
		userRepo:       userRepo,
		groupEnforcer:  groupEnforcer,
		mailService:    mailService,
	}
}

func (u *groupInvitationUsecase) CreateGroupInvitation(ctx context.Context, req *domain.CreateGroupInvitationRequestDTO, inviterID uuid.UUID) (*domain.GroupInvitationResponseDTO, error) {
	members, _, err := u.memberRepo.GetAll(ctx, &memberDomain.GroupMemberFilterDTO{
		GroupID: req.GroupID.String(),
		UserID:  req.InvitedUserID.String(),
	})
	if err != nil {
		return nil, err
	}
	if len(members) > 0 {
		return nil, errors.New("user is already a member of this group")
	}

	invitation := mapper.ToGroupInvitation(req, inviterID)
	err = u.invitationRepo.Create(ctx, invitation)
	if err != nil {
		return nil, err
	}
	response := mapper.ToGroupInvitationResponse(invitation)
	u.sendInvitationEmail(ctx, invitation)
	return response, nil
}

func (u *groupInvitationUsecase) sendInvitationEmail(ctx context.Context, invitation *models.GroupInvitation) {
	if u.mailService == nil || u.userRepo == nil || invitation == nil {
		return
	}

	invitedUser, err := u.userRepo.GetByID(ctx, invitation.InvitedUserID)
	if err != nil || invitedUser == nil || invitedUser.Email == "" {
		log.Printf("group invitation email skipped for user %s: user email not found: %v", invitation.InvitedUserID, err)
		return
	}

	groupName := invitation.GroupID.String()
	if u.groupRepo != nil {
		if group, groupErr := u.groupRepo.GetByID(ctx, invitation.GroupID); groupErr == nil && group != nil && group.Name != "" {
			groupName = group.Name
		}
	}

	inviterName := invitation.InvitedBy.String()
	if inviter, inviterErr := u.userRepo.GetByID(ctx, invitation.InvitedBy); inviterErr == nil && inviter != nil && inviter.Name != "" {
		inviterName = inviter.Name
	}

	expiresAt := "No expiry"
	if invitation.ExpiresAt != nil {
		expiresAt = invitation.ExpiresAt.Format("2006-01-02 15:04")
	}

	err = u.mailService.Send(ctx, mail.Email{
		To:       []string{invitedUser.Email},
		Subject:  "You have been invited to join " + groupName,
		Template: "group_invitation.html",
		Data: map[string]any{
			"UserName":    invitedUser.Name,
			"GroupName":   groupName,
			"InviterName": inviterName,
			"Role":        invitation.InvitedRole,
			"ExpiresAt":   expiresAt,
		},
	})
	if err != nil {
		log.Printf("failed to send group invitation email to %s: %v", invitedUser.Email, err)
	}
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
		Items: mapper.ToGroupInvitationResponseList(invitations),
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
			Role:    invitation.InvitedRole, // use role decided at invite time
			Status:  models.GroupMemberStatusActive,
		}
		// Ignore error if member already exists
		err := u.memberRepo.Create(ctx, newMember)
		if err == nil {
			_, _ = u.groupEnforcer.AddGroupingPolicy(invitation.InvitedUserID.String(), string(invitation.InvitedRole), invitation.GroupID.String())
		}
	}

	return mapper.ToGroupInvitationResponse(invitation), nil
}

func (u *groupInvitationUsecase) DeleteGroupInvitation(ctx context.Context, id uuid.UUID) error {
	return u.invitationRepo.Delete(ctx, id)
}
