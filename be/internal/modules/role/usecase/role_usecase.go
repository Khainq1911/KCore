package usecase

import (
	"context"
	"personal-life/internal/modules/role/domain"
	"personal-life/internal/modules/role/mapper"

	"github.com/google/uuid"
)

type roleUsecase struct {
	roleRepo domain.RoleRepository
}

func NewRoleUsecase(roleRepo domain.RoleRepository) domain.RoleUsecase {
	return &roleUsecase{
		roleRepo: roleRepo,
	}
}

func (u *roleUsecase) CreateRole(ctx context.Context, req *domain.CreateRoleRequestDTO) (*domain.RoleResponseDTO, error) {
	role := mapper.ToRole(req)
	err := u.roleRepo.Create(ctx, role)
	if err != nil {
		return nil, err
	}
	return mapper.ToRoleResponse(role), nil
}

func (u *roleUsecase) GetRoleByID(ctx context.Context, id uuid.UUID) (*domain.RoleResponseDTO, error) {
	role, err := u.roleRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToRoleResponse(role), nil
}

func (u *roleUsecase) GetAllRoles(ctx context.Context) ([]domain.RoleResponseDTO, error) {
	roles, err := u.roleRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	return mapper.ToRoleResponseList(roles), nil
}

func (u *roleUsecase) UpdateRole(ctx context.Context, id uuid.UUID, req *domain.UpdateRoleRequestDTO) (*domain.RoleResponseDTO, error) {
	role, err := u.roleRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Code != "" {
		role.Code = req.Code
	}
	if req.Name != "" {
		role.Name = req.Name
	}
	if req.Status != "" {
		role.Status = req.Status
	}

	err = u.roleRepo.Update(ctx, role)
	if err != nil {
		return nil, err
	}
	return mapper.ToRoleResponse(role), nil
}

func (u *roleUsecase) DeleteRole(ctx context.Context, id uuid.UUID) error {
	return u.roleRepo.Delete(ctx, id)
}
