package usecase

import (
	"context"
	"personal-life/internal/modules/permission/domain"
	"personal-life/internal/modules/permission/mapper"

	"github.com/google/uuid"
)

type permissionUsecase struct {
	permissionRepo domain.PermissionRepository
}

func NewPermissionUsecase(permissionRepo domain.PermissionRepository) domain.PermissionUsecase {
	return &permissionUsecase{
		permissionRepo: permissionRepo,
	}
}

func (u *permissionUsecase) CreatePermission(ctx context.Context, req *domain.CreatePermissionRequestDTO) (*domain.PermissionResponseDTO, error) {
	permission := mapper.ToPermission(req)
	err := u.permissionRepo.Create(ctx, permission)
	if err != nil {
		return nil, err
	}
	return mapper.ToPermissionResponse(permission), nil
}

func (u *permissionUsecase) GetPermissionByID(ctx context.Context, id uuid.UUID) (*domain.PermissionResponseDTO, error) {
	permission, err := u.permissionRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToPermissionResponse(permission), nil
}

func (u *permissionUsecase) GetAllPermissions(ctx context.Context) ([]domain.PermissionResponseDTO, error) {
	permissions, err := u.permissionRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}
	return mapper.ToPermissionResponseList(permissions), nil
}

func (u *permissionUsecase) UpdatePermission(ctx context.Context, id uuid.UUID, req *domain.UpdatePermissionRequestDTO) (*domain.PermissionResponseDTO, error) {
	permission, err := u.permissionRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		permission.Name = req.Name
	}
	if req.Path != "" {
		permission.Path = req.Path
	}
	if req.Method != "" {
		permission.Method = req.Method
	}
	if req.Status != "" {
		permission.Status = req.Status
	}

	err = u.permissionRepo.Update(ctx, permission)
	if err != nil {
		return nil, err
	}
	return mapper.ToPermissionResponse(permission), nil
}

func (u *permissionUsecase) DeletePermission(ctx context.Context, id uuid.UUID) error {
	return u.permissionRepo.Delete(ctx, id)
}
