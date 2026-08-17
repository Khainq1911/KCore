package usecase

import (
	"context"
	"personal-life/internal/modules/role/domain"
	"personal-life/internal/modules/role/mapper"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type roleUsecase struct {
	roleRepo domain.RoleRepository
	enforcer *casbin.Enforcer
}

func NewRoleUsecase(roleRepo domain.RoleRepository, enforcer *casbin.Enforcer) domain.RoleUsecase {
	return &roleUsecase{
		roleRepo: roleRepo,
		enforcer: enforcer,
	}
}

func (u *roleUsecase) CreateRole(ctx context.Context, req *domain.CreateRoleRequestDTO) (*domain.RoleResponseDTO, error) {
	role := mapper.ToRole(req)
	err := u.roleRepo.Create(ctx, role, req.PermissionIDs)
	if err != nil {
		return nil, err
	}
	// Fetch again to get full permissions loaded
	createdRole, _ := u.roleRepo.GetByID(ctx, role.ID)

	// Add policies to Casbin
	for _, p := range createdRole.Permissions {
		u.enforcer.AddPolicy(createdRole.Code, p.Path, p.Method)
	}
	u.enforcer.SavePolicy()

	return mapper.ToRoleResponse(createdRole), nil
}

func (u *roleUsecase) GetRoleByID(ctx context.Context, id uuid.UUID) (*domain.RoleResponseDTO, error) {
	role, err := u.roleRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	return mapper.ToRoleResponse(role), nil
}

func (u *roleUsecase) GetAllRoles(ctx context.Context, query *domain.GetRolesQueryDTO) (*domain.PaginatedRoleResponseDTO, error) {
	if query.Page < 1 {
		query.Page = 1
	}
	if query.Limit < 1 {
		query.Limit = 10
	}

	roles, totalCount, err := u.roleRepo.GetAll(ctx, query)
	if err != nil {
		return nil, err
	}

	totalPages := 0
	if query.Limit > 0 {
		totalPages = int((totalCount + int64(query.Limit) - 1) / int64(query.Limit))
	}

	return &domain.PaginatedRoleResponseDTO{
		Items:      mapper.ToRoleResponseList(roles),
		TotalCount: totalCount,
		Page:       query.Page,
		Limit:      query.Limit,
		TotalPages: totalPages,
	}, nil
}

func (u *roleUsecase) UpdateRole(ctx context.Context, id uuid.UUID, req *domain.UpdateRoleRequestDTO) (*domain.RoleResponseDTO, error) {
	role, err := u.roleRepo.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}

	if req.Name != "" {
		role.Name = req.Name
	}
	if req.Status != "" {
		role.Status = req.Status
	}

	err = u.roleRepo.Update(ctx, role, req.PermissionIDs)
	if err != nil {
		return nil, err
	}
	
	// Fetch again to get updated permissions loaded
	updatedRole, _ := u.roleRepo.GetByID(ctx, role.ID)

	// Sync policies in Casbin
	u.enforcer.RemoveFilteredPolicy(0, role.Code)
	for _, p := range updatedRole.Permissions {
		u.enforcer.AddPolicy(role.Code, p.Path, p.Method)
	}
	u.enforcer.SavePolicy()

	return mapper.ToRoleResponse(updatedRole), nil
}

func (u *roleUsecase) DeleteRole(ctx context.Context, id uuid.UUID) error {
	role, err := u.roleRepo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	err = u.roleRepo.Delete(ctx, id)
	if err == nil {
		// Remove policies from Casbin
		u.enforcer.RemoveFilteredPolicy(0, role.Code)
		u.enforcer.SavePolicy()
	}
	return err
}
