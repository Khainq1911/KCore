package usecase_test

import (
	"context"
	"errors"
	"testing"

	"personal-life/internal/models"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	groupMemberUsecase "personal-life/internal/modules/group_member/usecase"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
)

type mockGMRepo struct {
	members map[uuid.UUID]*models.GroupMember
}

func (m *mockGMRepo) Create(ctx context.Context, member *models.GroupMember) error {
	m.members[member.ID] = member
	return nil
}
func (m *mockGMRepo) GetByID(ctx context.Context, id uuid.UUID) (*models.GroupMember, error) {
	mem, exists := m.members[id]
	if !exists {
		return nil, errors.New("member not found")
	}
	return mem, nil
}
func (m *mockGMRepo) GetMemberByGroupAndUser(ctx context.Context, groupID, userID uuid.UUID) (*models.GroupMember, error) {
	for _, mem := range m.members {
		if mem.GroupID == groupID && mem.UserID == userID {
			return mem, nil
		}
	}
	return nil, errors.New("member not found")
}
func (m *mockGMRepo) GetAll(ctx context.Context, filter *groupMemberDomain.GroupMemberFilterDTO) ([]models.GroupMember, int64, error) {
	var list []models.GroupMember
	for _, mem := range m.members {
		list = append(list, *mem)
	}
	return list, int64(len(list)), nil
}
func (m *mockGMRepo) Update(ctx context.Context, member *models.GroupMember) error {
	m.members[member.ID] = member
	return nil
}
func (m *mockGMRepo) Delete(ctx context.Context, id uuid.UUID) error {
	delete(m.members, id)
	return nil
}

func TestGroupMemberUpdateOnlyOwner(t *testing.T) {
	ctx := context.Background()
	groupID := uuid.New()
	ownerUserID := uuid.New()
	regularUserID := uuid.New()
	targetMemberID := uuid.New()
	targetUserID := uuid.New()

	repo := &mockGMRepo{
		members: map[uuid.UUID]*models.GroupMember{
			uuid.New(): {
				GroupID: groupID,
				UserID:  ownerUserID,
				Role:    models.GroupRoleOwner,
				Status:  models.GroupMemberStatusActive,
			},
			uuid.New(): {
				GroupID: groupID,
				UserID:  regularUserID,
				Role:    models.GroupRoleMember,
				Status:  models.GroupMemberStatusActive,
			},
			targetMemberID: {
				ID:      targetMemberID,
				GroupID: groupID,
				UserID:  targetUserID,
				Role:    models.GroupRoleMember,
				Status:  models.GroupMemberStatusActive,
			},
		},
	}

	enforcer, _ := casbin.NewEnforcer()
	uc := groupMemberUsecase.NewGroupMemberUsecase(repo, enforcer)

	// 1. Regular member tries to update target member -> should fail
	_, err := uc.UpdateGroupMember(ctx, targetMemberID, &groupMemberDomain.UpdateGroupMemberRequestDTO{
		Role: models.GroupRoleAdmin,
	}, regularUserID)
	if err == nil {
		t.Fatalf("expected regular member updating another member to fail")
	}

	// 2. Group owner updates target member -> should succeed
	res, err := uc.UpdateGroupMember(ctx, targetMemberID, &groupMemberDomain.UpdateGroupMemberRequestDTO{
		Role: models.GroupRoleAdmin,
	}, ownerUserID)
	if err != nil {
		t.Fatalf("group owner should be able to update member: %v", err)
	}
	if res.Role != models.GroupRoleAdmin {
		t.Fatalf("expected role to be admin, got %s", res.Role)
	}
}
