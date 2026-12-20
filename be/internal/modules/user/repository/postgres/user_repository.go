package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/user/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type userRepository struct {
	db *gorm.DB
}

func NewUserRepository(db *gorm.DB) domain.UserRepository {
	return &userRepository{db: db}
}

func (r *userRepository) Create(ctx context.Context, user *models.User) error {
	return r.db.WithContext(ctx).Create(user).Error
}

func (r *userRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.User, error) {
	var user models.User
	err := r.db.WithContext(ctx).First(&user, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) GetWithRolesAndPermissions(ctx context.Context, id uuid.UUID) (*models.User, error) {
	var user models.User
	err := r.db.WithContext(ctx).Preload("Roles").Preload("Roles.Permissions").First(&user, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) GetByEmail(ctx context.Context, email string) (*models.User, error) {
	var user models.User
	err := r.db.WithContext(ctx).Preload("Roles").Where("LOWER(email) = LOWER(?)", email).First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

func (r *userRepository) GetRoleByCode(ctx context.Context, code string) (*models.Role, error) {
	var role models.Role
	if err := r.db.WithContext(ctx).Where("code = ?", code).First(&role).Error; err != nil {
		return nil, err
	}
	return &role, nil
}

func (r *userRepository) GetAll(ctx context.Context, queryParams *domain.GetUsersQueryDTO) ([]models.User, int64, error) {
	var users []models.User
	var totalCount int64

	query := r.db.WithContext(ctx).Model(&models.User{})

	if queryParams.Name != "" {
		query = query.Where("name ILIKE ?", "%"+queryParams.Name+"%")
	}
	if queryParams.Email != "" {
		query = query.Where("email ILIKE ?", "%"+queryParams.Email+"%")
	}
	if queryParams.Phone != "" {
		query = query.Where("phone ILIKE ?", "%"+queryParams.Phone+"%")
	}
	if queryParams.Status != "" {
		query = query.Where("status = ?", queryParams.Status)
	}

	err := query.Count(&totalCount).Error
	if err != nil {
		return nil, 0, err
	}

	offset := (queryParams.Page - 1) * queryParams.Limit
	err = query.Offset(offset).Limit(queryParams.Limit).Find(&users).Error
	if err != nil {
		return nil, 0, err
	}

	return users, totalCount, nil
}

func (r *userRepository) Update(ctx context.Context, user *models.User) error {
	// Security state is owned by the auth transactions. A profile/password update
	// may hold an older user snapshot and must not overwrite a newly enabled MFA
	// setting or reset a concurrent verification lock.
	return r.db.WithContext(ctx).Omit("MFAEnabled", "MFAFailedAttempts", "MFALockedUntil").Save(user).Error
}

func (r *userRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.User{}, "id = ?", id).Error
}

func (r *userRepository) AssignRoles(ctx context.Context, user *models.User, roles []models.Role) error {
	return r.db.WithContext(ctx).Model(user).Association("Roles").Replace(roles)
}
