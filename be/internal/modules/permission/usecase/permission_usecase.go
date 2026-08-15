package usecase

import (
	"context"
	"personal-life/internal/modules/permission/domain"
	"personal-life/internal/models"
	"personal-life/internal/modules/permission/mapper"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type permissionUsecase struct {
	permissionRepo        domain.PermissionRepository
	registeredPermissions []models.Permission
	enforcer              *casbin.Enforcer
}

func NewPermissionUsecase(permissionRepo domain.PermissionRepository, registeredPermissions []models.Permission, enforcer *casbin.Enforcer) domain.PermissionUsecase {
	return &permissionUsecase{
		permissionRepo:        permissionRepo,
		registeredPermissions: registeredPermissions,
		enforcer:              enforcer,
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

func (u *permissionUsecase) GetAllPermissions(ctx context.Context, query *domain.GetPermissionsQueryDTO) (*domain.PaginatedPermissionResponseDTO, error) {
	permissions, totalCount, err := u.permissionRepo.GetAll(ctx, query.Page, query.Limit, query.Search)
	if err != nil {
		return nil, err
	}
	
	totalPages := 0
	if query.Limit > 0 {
		totalPages = int((totalCount + int64(query.Limit) - 1) / int64(query.Limit))
	}

	return &domain.PaginatedPermissionResponseDTO{
		Items:      mapper.ToPermissionResponseList(permissions),
		TotalCount: totalCount,
		Page:       query.Page,
		Limit:      query.Limit,
		TotalPages: totalPages,
	}, nil
}

func (u *permissionUsecase) UpdatePermission(ctx context.Context, id uuid.UUID, req *domain.UpdatePermissionRequestDTO) (*domain.PermissionResponseDTO, error) {
	permission, err := u.permissionRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Code != "" {
		permission.Code = req.Code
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

func (u *permissionUsecase) SyncPermissions(ctx context.Context) error {
	allExisting, err := u.permissionRepo.FindAll(ctx)
	if err != nil {
		return err
	}

	incomingMap := make(map[string]bool)
	for _, p := range u.registeredPermissions {
		key := p.Path + "::" + p.Method
		incomingMap[key] = true
	}

	var idsToDelete []uuid.UUID
	for _, p := range allExisting {
		key := p.Path + "::" + p.Method
		if !incomingMap[key] {
			idsToDelete = append(idsToDelete, p.ID)
			u.enforcer.RemoveFilteredPolicy(1, p.Path, p.Method)
		}
	}

	if len(idsToDelete) > 0 {
		err = u.permissionRepo.DeleteMultiple(ctx, idsToDelete)
		if err != nil {
			return err
		}
	}

	if len(u.registeredPermissions) == 0 {
		u.enforcer.SavePolicy()
		return nil
	}

	err = u.permissionRepo.UpsertAll(ctx, u.registeredPermissions)
	if err != nil {
		return err
	}

	// Grant all permissions to ADMIN role in DB
	err = u.permissionRepo.AssignAllToAdmin(ctx, u.registeredPermissions)
	if err != nil {
		return err
	}

	// Grant all permissions to ADMIN role in Casbin
	u.enforcer.RemoveFilteredPolicy(0, "ADMIN")
	for _, p := range u.registeredPermissions {
		u.enforcer.AddPolicy("ADMIN", p.Path, p.Method)
	}
	u.enforcer.SavePolicy()

	return nil
}
