package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/group_invitation/domain"

	"github.com/google/uuid"
)

func ToGroupInvitationResponse(invitation *models.GroupInvitation) *domain.GroupInvitationResponseDTO {
	if invitation == nil {
		return nil
	}
	return &domain.GroupInvitationResponseDTO{
		ID:               invitation.ID,
		GroupID:          invitation.GroupID,
		GroupName:        invitation.Group.Name,
		InvitedUserID:    invitation.InvitedUserID,
		InvitedUserName:  invitation.InvitedUser.Name,
		InvitedUserEmail: invitation.InvitedUser.Email,
		InvitedBy:        invitation.InvitedBy,
		InviterName:      invitation.Inviter.Name,
		InvitedRole:      invitation.InvitedRole,
		Status:           invitation.Status,
		ExpiresAt:        invitation.ExpiresAt,
		CreatedAt:        invitation.CreatedAt,
		UpdatedAt:        invitation.UpdatedAt,
	}
}

func ToGroupInvitationResponseList(invitations []models.GroupInvitation) []domain.GroupInvitationResponseDTO {
	var list []domain.GroupInvitationResponseDTO
	for _, i := range invitations {
		list = append(list, *ToGroupInvitationResponse(&i))
	}
	if list == nil {
		return []domain.GroupInvitationResponseDTO{}
	}
	return list
}

func ToGroupInvitation(req *domain.CreateGroupInvitationRequestDTO, inviterID uuid.UUID) *models.GroupInvitation {
	status := models.InvitationStatusPending
	if req.Status != "" {
		status = req.Status
	}

	invitedRole := models.GroupRoleMember
	if req.InvitedRole != "" {
		invitedRole = req.InvitedRole
	}

	return &models.GroupInvitation{
		GroupID:       req.GroupID,
		InvitedUserID: req.InvitedUserID,
		InvitedBy:     inviterID,
		InvitedRole:   invitedRole,
		Status:        status,
		ExpiresAt:     req.ExpiresAt,
	}
}
