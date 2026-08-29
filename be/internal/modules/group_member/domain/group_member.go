package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

var ModulePermissions = []models.Permission{
	{Code: "group_member:create", Name: "Create Group Member", Path: "/api/v1/group-members", Method: "POST"},
	{Code: "group_member:view_all", Name: "View All Group Members", Path: "/api/v1/group-members", Method: "GET"},
	{Code: "group_member:view_by_id", Name: "View Group Member By ID", Path: "/api/v1/group-members/:id", Method: "GET"},
	{Code: "group_member:update", Name: "Update Group Member", Path: "/api/v1/group-members/:id", Method: "PUT"},
	{Code: "group_member:delete", Name: "Delete Group Member", Path: "/api/v1/group-members/:id", Method: "DELETE"},
}

type CreateGroupMemberRequestDTO struct {
	GroupID uuid.UUID                `json:"group_id" binding:"required"`
	UserID  uuid.UUID                `json:"user_id" binding:"required"`
	Role    models.GroupRole         `json:"role"`
	Status  models.GroupMemberStatus `json:"status"`
}

type UpdateGroupMemberRequestDTO struct {
	Role   models.GroupRole         `json:"role"`
	Status models.GroupMemberStatus `json:"status"`
}

type GroupMemberResponseDTO struct {
	ID        uuid.UUID                `json:"id"`
	GroupID   uuid.UUID                `json:"group_id"`
	UserID    uuid.UUID                `json:"user_id"`
	UserName  string                   `json:"user_name"`
	UserEmail string                   `json:"user_email"`
	Role      models.GroupRole         `json:"role"`
	Status    models.GroupMemberStatus `json:"status"`
	JoinedAt  *time.Time               `json:"joined_at,omitempty"`
	CreatedAt time.Time                `json:"created_at"`
	UpdatedAt time.Time                `json:"updated_at"`
}

type GroupMemberFilterDTO struct {
	GroupID string                   `form:"group_id"`
	UserID  string                   `form:"user_id"`
	Status  models.GroupMemberStatus `form:"status"`
	Role    models.GroupRole         `form:"role"`
	Page    int                      `form:"page,default=1"`
	Limit   int                      `form:"limit,default=10"`
}

type PaginatedGroupMemberResponseDTO struct {
	Items []GroupMemberResponseDTO `json:"items"`
	Total int64                    `json:"total"`
	Page  int                      `json:"page"`
	Limit int                      `json:"limit"`
}

type GroupMemberRepository interface {
	Create(ctx context.Context, member *models.GroupMember) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.GroupMember, error)
	GetMemberByGroupAndUser(ctx context.Context, groupID, userID uuid.UUID) (*models.GroupMember, error)
	GetAll(ctx context.Context, filter *GroupMemberFilterDTO) ([]models.GroupMember, int64, error)
	Update(ctx context.Context, member *models.GroupMember) error
	Delete(ctx context.Context, id uuid.UUID) error
}

type GroupMemberUsecase interface {
	CreateGroupMember(ctx context.Context, req *CreateGroupMemberRequestDTO) (*GroupMemberResponseDTO, error)
	GetGroupMemberByID(ctx context.Context, id uuid.UUID) (*GroupMemberResponseDTO, error)
	GetAllGroupMembers(ctx context.Context, filter *GroupMemberFilterDTO) (*PaginatedGroupMemberResponseDTO, error)
	UpdateGroupMember(ctx context.Context, id uuid.UUID, req *UpdateGroupMemberRequestDTO, currentUserID uuid.UUID) (*GroupMemberResponseDTO, error)
	DeleteGroupMember(ctx context.Context, id uuid.UUID) error
}
