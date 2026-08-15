package usecase

import (
	"context"
	"personal-life/internal/modules/user/domain"
	"personal-life/internal/modules/user/mapper"

	"github.com/google/uuid"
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
	user := mapper.ToUser(req)
	err := u.userRepo.Create(ctx, user)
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

func (u *userUsecase) GetAllUsers(ctx context.Context, query *domain.GetUsersQueryDTO) (*domain.PaginatedUserResponseDTO, error) {
	page := query.Page
	if page < 1 {
		page = 1
	}
	limit := query.Limit
	if limit < 1 {
		limit = 10
	}

	users, totalCount, err := u.userRepo.GetAll(ctx, page, limit, query.Name, query.Email, query.Phone)
	if err != nil {
		return nil, err
	}

	totalPages := int((totalCount + int64(limit) - 1) / int64(limit))

	return &domain.PaginatedUserResponseDTO{
		Items:      mapper.ToUserResponseList(users),
		TotalCount: totalCount,
		Page:       page,
		Limit:      limit,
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
