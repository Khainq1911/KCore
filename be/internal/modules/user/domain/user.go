package domain

import (
	"context"
	"personal-life/internal/models"
	"time"

	"github.com/google/uuid"
)

type CreateUserRequestDTO struct {
	Name     string `json:"name" binding:"required"`
	Phone    string `json:"phone"`
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
	Status   string `json:"status"`
}

type UpdateUserRequestDTO struct {
	Name     string `json:"name"`
	Phone    string `json:"phone"`
	Email    string `json:"email"`
	Password string `json:"password"`
	Status   string `json:"status"`
}

type ChangePasswordRequestDTO struct {
	CurrentPassword string `json:"current_password" binding:"required"`
	NewPassword     string `json:"new_password" binding:"required"`
}

type AssignUserRolesRequestDTO struct {
	RoleIDs []uuid.UUID `json:"role_ids" binding:"required"`
}

type UserResponseDTO struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	Phone     string    `json:"phone"`
	Email     string    `json:"email"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type GetMeRoleDTO struct {
	ID   uuid.UUID `json:"id"`
	Code string    `json:"code"`
	Name string    `json:"name"`
}

type GetMePermissionDTO struct {
	ID     uuid.UUID `json:"id"`
	Code   string    `json:"code"`
	Name   string    `json:"name"`
	Path   string    `json:"path"`
	Method string    `json:"method"`
}

type GetMeResponseDTO struct {
	User        UserResponseDTO      `json:"user_info"`
	Roles       []GetMeRoleDTO       `json:"roles"`
	Permissions []GetMePermissionDTO `json:"permissions"`
}

type GetUsersQueryDTO struct {
	Page   int    `form:"page,default=1"`
	Limit  int    `form:"limit,default=10"`
	Name   string `form:"name"`
	Email  string `form:"email"`
	Phone  string `form:"phone"`
	Status string `form:"status"`
}

type PaginatedUserResponseDTO struct {
	Items      []UserResponseDTO `json:"items"`
	TotalCount int64             `json:"total_count"`
	Page       int               `json:"page"`
	Limit      int               `json:"limit"`
	TotalPages int               `json:"total_pages"`
}

type UserRepository interface {
	Create(ctx context.Context, user *models.User) error
	GetByID(ctx context.Context, id uuid.UUID) (*models.User, error)
	GetByEmail(ctx context.Context, email string) (*models.User, error)
	GetRoleByCode(ctx context.Context, code string) (*models.Role, error)
	GetWithRolesAndPermissions(ctx context.Context, id uuid.UUID) (*models.User, error)
	GetAll(ctx context.Context, query *GetUsersQueryDTO) ([]models.User, int64, error)
	Update(ctx context.Context, user *models.User) error
	Delete(ctx context.Context, id uuid.UUID) error
	AssignRoles(ctx context.Context, user *models.User, roles []models.Role) error
}

type UserUsecase interface {
	CreateUser(ctx context.Context, req *CreateUserRequestDTO) (*UserResponseDTO, error)
	GetUserByID(ctx context.Context, id uuid.UUID) (*UserResponseDTO, error)
	GetMe(ctx context.Context, id uuid.UUID) (*GetMeResponseDTO, error)
	ChangePassword(ctx context.Context, id uuid.UUID, req *ChangePasswordRequestDTO) error
	GetAllUsers(ctx context.Context, query *GetUsersQueryDTO) (*PaginatedUserResponseDTO, error)
	UpdateUser(ctx context.Context, id uuid.UUID, req *UpdateUserRequestDTO) (*UserResponseDTO, error)
	DeleteUser(ctx context.Context, id uuid.UUID) error
	GetUserRoles(ctx context.Context, id uuid.UUID) ([]GetMeRoleDTO, error)
	AssignRoles(ctx context.Context, id uuid.UUID, req *AssignUserRolesRequestDTO) error
}
