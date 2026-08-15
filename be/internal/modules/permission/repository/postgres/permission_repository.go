package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/permission/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type permissionRepository struct {
	db *gorm.DB
}

func NewPermissionRepository(db *gorm.DB) domain.PermissionRepository {
	return &permissionRepository{db: db}
}

func (r *permissionRepository) Create(ctx context.Context, permission *models.Permission) error {
	return r.db.WithContext(ctx).Create(permission).Error
}

func (r *permissionRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Permission, error) {
	var permission models.Permission
	err := r.db.WithContext(ctx).First(&permission, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &permission, nil
}

func (r *permissionRepository) GetAll(ctx context.Context, queryParams *domain.GetPermissionsQueryDTO) ([]models.Permission, int64, error) {
	var permissions []models.Permission
	var totalCount int64

	query := r.db.WithContext(ctx).Model(&models.Permission{})

	if queryParams.Search != "" {
		searchTerm := "%" + queryParams.Search + "%"
		query = query.Where("name ILIKE ? OR code ILIKE ?", searchTerm, searchTerm)
	}
	if queryParams.Status != "" {
		query = query.Where("status = ?", queryParams.Status)
	}

	err := query.Count(&totalCount).Error
	if err != nil {
		return nil, 0, err
	}

	offset := (queryParams.Page - 1) * queryParams.Limit
	err = query.Offset(offset).Limit(queryParams.Limit).Order("created_at DESC").Find(&permissions).Error

	return permissions, totalCount, err
}

func (r *permissionRepository) FindAll(ctx context.Context) ([]models.Permission, error) {
	var permissions []models.Permission
	err := r.db.WithContext(ctx).Find(&permissions).Error
	return permissions, err
}

func (r *permissionRepository) Update(ctx context.Context, permission *models.Permission) error {
	return r.db.WithContext(ctx).Save(permission).Error
}

func (r *permissionRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.Permission{}, "id = ?", id).Error
}

func (r *permissionRepository) DeleteMultiple(ctx context.Context, ids []uuid.UUID) error {
	if len(ids) == 0 {
		return nil
	}
	err := r.db.WithContext(ctx).Exec("DELETE FROM role_permissions WHERE permission_id IN ?", ids).Error
	if err != nil {
		return err
	}
	return r.db.WithContext(ctx).Where("id IN ?", ids).Delete(&models.Permission{}).Error
}

func (r *permissionRepository) UpsertAll(ctx context.Context, permissions []models.Permission) error {
	if len(permissions) == 0 {
		return nil
	}
	return r.db.WithContext(ctx).Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "path"}, {Name: "method"}},
		DoUpdates: clause.AssignmentColumns([]string{"code", "name", "updated_at"}),
	}).Create(&permissions).Error
}

func (r *permissionRepository) AssignAllToAdmin(ctx context.Context, permissions []models.Permission) error {
	var adminRole models.Role
	if err := r.db.WithContext(ctx).Where("code = ?", "ADMIN").First(&adminRole).Error; err != nil {
		return err // Admin role might not exist, or DB error
	}

	// Fetch the full permission models from DB so they have IDs
	var permsFromDB []models.Permission
	paths := make([]string, len(permissions))
	for i, p := range permissions {
		paths[i] = p.Path
	}
	// Optimistic fetch for the requested paths
	if err := r.db.WithContext(ctx).Where("path IN ?", paths).Find(&permsFromDB).Error; err != nil {
		return err
	}

	return r.db.WithContext(ctx).Model(&adminRole).Association("Permissions").Replace(&permsFromDB)
}
