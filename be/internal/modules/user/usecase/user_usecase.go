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

func (u *userUsecase) GetAllUsers(ctx context.Context) ([]domain.UserResponseDTO, error) {
	users, err := u.userRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	return mapper.ToUserResponseList(users), nil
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
