package usecase

import (
	"context"
	"errors"
	"personal-life/internal/models"
	"personal-life/internal/modules/user/domain"
	"personal-life/internal/modules/user/mapper"

	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type userUsecase struct {
	userRepo domain.UserRepository
}

func NewUserUsecase(userRepo domain.UserRepository) domain.UserUsecase {
	return &userUsecase{
		userRepo: userRepo,
	}
}

func (u *userUsecase) CreateUser(ctx context.Context, req *domain.CreateUserRequestDTO) (*domain.UserResponseDTO, error) {
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, errors.New("failed to hash password")
	}
	req.Password = string(hashedPassword)

	user := mapper.ToUser(req)
	err = u.userRepo.Create(ctx, user)
	if err != nil {
		return nil, err
	}
	return mapper.ToUserResponse(user), nil
}

func (u *userUsecase) GetUserByID(ctx context.Context, id uuid.UUID) (*domain.UserResponseDTO, error) {
	user, err := u.userRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToUserResponse(user), nil
}

func (u *userUsecase) GetMe(ctx context.Context, id uuid.UUID) (*domain.GetMeResponseDTO, error) {
	user, err := u.userRepo.GetWithRolesAndPermissions(ctx, id)
	if err != nil {
		return nil, err
	}

	userDto := domain.UserResponseDTO{
		ID:        user.ID,
		Name:      user.Name,
		Phone:     user.Phone,
		Email:     user.Email,
		Status:    user.Status,
		CreatedAt: user.CreatedAt,
		UpdatedAt: user.UpdatedAt,
	}

	var roles []domain.GetMeRoleDTO
	var permissions []domain.GetMePermissionDTO
	permMap := make(map[uuid.UUID]bool)

	for _, r := range user.Roles {
		roles = append(roles, domain.GetMeRoleDTO{
			ID:   r.ID,
			Code: r.Code,
			Name: r.Name,
		})
		for _, p := range r.Permissions {
			if !permMap[p.ID] {
				permMap[p.ID] = true
				permissions = append(permissions, domain.GetMePermissionDTO{
					ID:     p.ID,
					Code:   p.Code,
					Name:   p.Name,
					Path:   p.Path,
					Method: p.Method,
				})
			}
		}
	}

	return &domain.GetMeResponseDTO{
		User:        userDto,
		Roles:       roles,
		Permissions: permissions,
	}, nil
}

func (u *userUsecase) ChangePassword(ctx context.Context, id uuid.UUID, req *domain.ChangePasswordRequestDTO) error {
	if len(req.NewPassword) < 6 {
		return errors.New("new password must be at least 6 characters")
	}
	if req.CurrentPassword == req.NewPassword {
		return errors.New("new password must be different from current password")
	}

	user, err := u.userRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.CurrentPassword)); err != nil {
		return errors.New("current password is incorrect")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		return errors.New("failed to hash password")
	}
	user.Password = string(hashedPassword)
	return u.userRepo.Update(ctx, user)
}

func (u *userUsecase) GetAllUsers(ctx context.Context, query *domain.GetUsersQueryDTO) (*domain.PaginatedUserResponseDTO, error) {
	if query.Page < 1 {
		query.Page = 1
	}
	if query.Limit < 1 {
		query.Limit = 10
	}

	users, totalCount, err := u.userRepo.GetAll(ctx, query)
	if err != nil {
		return nil, err
	}

	totalPages := int((totalCount + int64(query.Limit) - 1) / int64(query.Limit))

	return &domain.PaginatedUserResponseDTO{
		Items:      mapper.ToUserResponseList(users),
		TotalCount: totalCount,
		Page:       query.Page,
		Limit:      query.Limit,
		TotalPages: totalPages,
	}, nil
}

func (u *userUsecase) UpdateUser(ctx context.Context, id uuid.UUID, req *domain.UpdateUserRequestDTO) (*domain.UserResponseDTO, error) {
	user, err := u.userRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		user.Name = req.Name
	}
	if req.Phone != "" {
		user.Phone = req.Phone
	}
	if req.Email != "" {
		user.Email = req.Email
	}
	if req.Password != "" {
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
		if err != nil {
			return nil, errors.New("failed to hash password")
		}
		user.Password = string(hashedPassword)
	}
	if req.Status != "" {
		user.Status = req.Status
	}

	err = u.userRepo.Update(ctx, user)
	if err != nil {
		return nil, err
	}
	return mapper.ToUserResponse(user), nil
}

func (u *userUsecase) DeleteUser(ctx context.Context, id uuid.UUID) error {
	return u.userRepo.Delete(ctx, id)
}

func (u *userUsecase) GetUserRoles(ctx context.Context, id uuid.UUID) ([]domain.GetMeRoleDTO, error) {
	user, err := u.userRepo.GetWithRolesAndPermissions(ctx, id)
	if err != nil {
		return nil, err
	}
	var roles []domain.GetMeRoleDTO
	for _, r := range user.Roles {
		roles = append(roles, domain.GetMeRoleDTO{
			ID:   r.ID,
			Code: r.Code,
			Name: r.Name,
		})
	}
	return roles, nil
}

func (u *userUsecase) AssignRoles(ctx context.Context, id uuid.UUID, req *domain.AssignUserRolesRequestDTO) error {
	user, err := u.userRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	var roles []models.Role
	for _, roleID := range req.RoleIDs {
		roles = append(roles, models.Role{ID: roleID})
	}

	return u.userRepo.AssignRoles(ctx, user, roles)
}
