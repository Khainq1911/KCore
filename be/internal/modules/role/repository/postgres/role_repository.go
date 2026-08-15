package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/role/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type roleRepository struct {
	db *gorm.DB
}

func NewRoleRepository(db *gorm.DB) domain.RoleRepository {
	return &roleRepository{db: db}
}

func (r *roleRepository) Create(ctx context.Context, role *models.Role, permissionIDs []uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(role).Error; err != nil {
			return err
		}
		if len(permissionIDs) > 0 {
			var permissions []models.Permission
			if err := tx.Where("id IN ?", permissionIDs).Find(&permissions).Error; err != nil {
				return err
			}
			if err := tx.Model(role).Association("Permissions").Replace(permissions); err != nil {
				return err
			}
		}
		return nil
	})
}

func (r *roleRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.Role, error) {
	var role models.Role
	err := r.db.WithContext(ctx).Preload("Permissions").First(&role, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &role, nil
}

func (r *roleRepository) GetAll(ctx context.Context, queryParams *domain.GetRolesQueryDTO) ([]models.Role, int64, error) {
	var roles []models.Role
	var totalCount int64

	query := r.db.WithContext(ctx).Model(&models.Role{}).Preload("Permissions")

	if queryParams.Name != "" {
		query = query.Where("name ILIKE ?", "%"+queryParams.Name+"%")
	}
	if queryParams.Status != "" {
		query = query.Where("status = ?", queryParams.Status)
	}

	err := query.Count(&totalCount).Error
	if err != nil {
		return nil, 0, err
	}

	offset := (queryParams.Page - 1) * queryParams.Limit
	err = query.Offset(offset).Limit(queryParams.Limit).Order("created_at DESC").Find(&roles).Error

	return roles, totalCount, err
}

func (r *roleRepository) Update(ctx context.Context, role *models.Role, permissionIDs []uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(role).Error; err != nil {
			return err
		}
		var permissions []models.Permission
		if len(permissionIDs) > 0 {
			if err := tx.Where("id IN ?", permissionIDs).Find(&permissions).Error; err != nil {
				return err
			}
		}
		if err := tx.Model(role).Association("Permissions").Replace(permissions); err != nil {
			return err
		}
		return nil
	})
}

func (r *roleRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("DELETE FROM role_permissions WHERE role_id = ?", id).Error; err != nil {
			return err
		}
		return tx.Delete(&models.Role{}, "id = ?", id).Error
	})
}
