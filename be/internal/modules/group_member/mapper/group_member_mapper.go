package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/group_member/domain"
	"time"
)

func ToGroupMemberResponse(member *models.GroupMember) *domain.GroupMemberResponseDTO {
	if member == nil {
		return nil
	}
	return &domain.GroupMemberResponseDTO{
		ID:        member.ID,
		GroupID:   member.GroupID,
		UserID:    member.UserID,
		UserName:  member.User.Name,
		UserEmail: member.User.Email,
		Role:      member.Role,
		Status:    member.Status,
		JoinedAt:  member.JoinedAt,
		CreatedAt: member.CreatedAt,
		UpdatedAt: member.UpdatedAt,
	}
}

func ToGroupMemberResponseList(members []models.GroupMember) []domain.GroupMemberResponseDTO {
	var list []domain.GroupMemberResponseDTO
	for _, m := range members {
		list = append(list, *ToGroupMemberResponse(&m))
	}
	if list == nil {
		return []domain.GroupMemberResponseDTO{}
	}
	return list
}

func ToGroupMember(req *domain.CreateGroupMemberRequestDTO) *models.GroupMember {
	role := models.GroupRoleMember
	if req.Role != "" {
		role = req.Role
	}

	status := models.GroupMemberStatusActive
	if req.Status != "" {
		status = req.Status
	}

	now := time.Now()
	return &models.GroupMember{
		GroupID:  req.GroupID,
		UserID:   req.UserID,
		Role:     role,
		Status:   status,
		JoinedAt: &now,
	}
}
