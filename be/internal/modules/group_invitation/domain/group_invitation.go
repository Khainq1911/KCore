package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "group_invitation:create", Name: "Create Group Invitation", Path: "/api/v1/group-invitations", Method: "POST"},
	{Code: "group_invitation:view_all", Name: "View All Group Invitations", Path: "/api/v1/group-invitations", Method: "GET"},
	{Code: "group_invitation:view_my", Name: "View My Group Invitations", Path: "/api/v1/group-invitations/me", Method: "GET"},
	{Code: "group_invitation:view_by_id", Name: "View Group Invitation By ID", Path: "/api/v1/group-invitations/:id", Method: "GET"},
	{Code: "group_invitation:update", Name: "Update Group Invitation", Path: "/api/v1/group-invitations/:id", Method: "PUT"},
	{Code: "group_invitation:delete", Name: "Delete Group Invitation", Path: "/api/v1/group-invitations/:id", Method: "DELETE"},
}

type CreateGroupInvitationRequestDTO struct {
	GroupID       uuid.UUID               `json:"group_id" binding:"required"`
	InvitedUserID uuid.UUID               `json:"invited_user_id" binding:"required"`
	InvitedRole   models.GroupRole        `json:"invited_role"`
	Status        models.InvitationStatus `json:"status"`
	ExpiresAt     *time.Time              `json:"expires_at,omitempty"`
}

type UpdateGroupInvitationRequestDTO struct {
	InvitedRole *models.GroupRole        `json:"invited_role"`
	Status      models.InvitationStatus  `json:"status"`
	ExpiresAt   *time.Time               `json:"expires_at,omitempty"`
}

type GroupInvitationResponseDTO struct {
	ID               uuid.UUID               `json:"id"`
	GroupID          uuid.UUID               `json:"group_id"`
	GroupName        string                  `json:"group_name"`
	InvitedUserID    uuid.UUID               `json:"invited_user_id"`
	InvitedUserName  string                  `json:"invited_user_name"`
	InvitedUserEmail string                  `json:"invited_user_email"`
	InvitedBy        uuid.UUID               `json:"invited_by"`
	InviterName      string                  `json:"inviter_name"`
	InvitedRole      models.GroupRole        `json:"invited_role"`
	Status           models.InvitationStatus `json:"status"`
	ExpiresAt        *time.Time              `json:"expires_at,omitempty"`
	CreatedAt        time.Time               `json:"created_at"`
	UpdatedAt        time.Time               `json:"updated_at"`
}

type GroupInvitationFilterDTO struct {
	GroupID       string                  `form:"group_id"`
	GroupName     string                  `form:"group_name"`
	InvitedUserID string                  `form:"invited_user_id"`
	Status        models.InvitationStatus `form:"status"`
	Page          int                     `form:"page,default=1"`
	Limit         int                     `form:"limit,default=10"`
}

type PaginatedGroupInvitationResponseDTO struct {
	Items []GroupInvitationResponseDTO `json:"items"`
	Total int64                        `json:"total"`
	Page  int                          `json:"page"`
	Limit int                          `json:"limit"`
}

type GroupInvitationRepository interface {
	Create(ctx context.Context, invitation *models.GroupInvitation) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.GroupInvitation, error)
	GetAll(ctx context.Context, filter *GroupInvitationFilterDTO) ([]models.GroupInvitation, int64, error)
	Update(ctx context.Context, invitation *models.GroupInvitation) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type GroupInvitationUsecase interface {
	CreateGroupInvitation(ctx context.Context, req *CreateGroupInvitationRequestDTO, inviterID uuid.UUID) (*GroupInvitationResponseDTO, error)
	GetGroupInvitationByID(ctx context.Context, id uuid.UUID) (*GroupInvitationResponseDTO, error)
	GetAllGroupInvitations(ctx context.Context, filter *GroupInvitationFilterDTO) (*PaginatedGroupInvitationResponseDTO, error)
	UpdateGroupInvitation(ctx context.Context, id uuid.UUID, req *UpdateGroupInvitationRequestDTO) (*GroupInvitationResponseDTO, error)
	DeleteGroupInvitation(ctx context.Context, id uuid.UUID) error
}
