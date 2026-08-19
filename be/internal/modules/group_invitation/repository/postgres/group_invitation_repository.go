package postgres

import (
	"context"
	"personal-life/internal/models"
	"personal-life/internal/modules/group_invitation/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type groupInvitationRepository struct {
	db *gorm.DB
}

func NewGroupInvitationRepository(db *gorm.DB) domain.GroupInvitationRepository {
	return &groupInvitationRepository{db: db}
}

func (r *groupInvitationRepository) Create(ctx context.Context, invitation *models.GroupInvitation) error {
	return r.db.WithContext(ctx).Create(invitation).Error
}

func (r *groupInvitationRepository) GetByID(ctx context.Context, id uuid.UUID) (*models.GroupInvitation, error) {
	var invitation models.GroupInvitation
	err := r.db.WithContext(ctx).Where("id = ?", id).First(&invitation).Error
	if err != nil {
		return nil, err
	}
	return &invitation, nil
}

func (r *groupInvitationRepository) GetAll(ctx context.Context, filter *domain.GroupInvitationFilterDTO) ([]models.GroupInvitation, int64, error) {
	var invitations []models.GroupInvitation
	var total int64

	query := r.db.WithContext(ctx).Model(&models.GroupInvitation{}).
		Preload("InvitedUser").
		Preload("Inviter").
		Preload("Group")

	if filter != nil {
		if filter.GroupID != "" {
			query = query.Where("group_invitations.group_id = ?", filter.GroupID)
		}
		if filter.InvitedUserID != "" {
			query = query.Where("group_invitations.invited_user_id = ?", filter.InvitedUserID)
		}
		if filter.GroupName != "" {
			query = query.Joins("JOIN groups ON groups.id = group_invitations.group_id").Where("groups.name ILIKE ?", "%"+filter.GroupName+"%")
		}
		if filter.Status != "" {
			query = query.Where("group_invitations.status = ?", filter.Status)
		}
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if filter != nil && filter.Limit > 0 {
		offset := (filter.Page - 1) * filter.Limit
		query = query.Offset(offset).Limit(filter.Limit)
	}

	err := query.Preload("InvitedUser").Preload("Inviter").Find(&invitations).Error
	return invitations, total, err
}

func (r *groupInvitationRepository) Update(ctx context.Context, invitation *models.GroupInvitation) error {
	return r.db.WithContext(ctx).Save(invitation).Error
}

func (r *groupInvitationRepository) Delete(ctx context.Context, id uuid.UUID) error {
	return r.db.WithContext(ctx).Delete(&models.GroupInvitation{}, "id = ?", id).Error
}
