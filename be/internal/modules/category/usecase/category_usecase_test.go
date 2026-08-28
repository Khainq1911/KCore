package usecase_test

import (
	"context"
	"errors"
	"testing"

	"personal-life/internal/models"
	categoryDomain "personal-life/internal/modules/category/domain"
	categoryUsecase "personal-life/internal/modules/category/usecase"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"

	"github.com/google/uuid"
)

// MockCategoryRepo
type mockCategoryRepo struct {
	categories map[uuid.UUID]*models.Category
}

func (m *mockCategoryRepo) Create(ctx context.Context, category *models.Category) error {
	if category.ID == uuid.Nil {
		category.ID = uuid.New()
	}
	m.categories[category.ID] = category
	return nil
}

func (m *mockCategoryRepo) GetByID(ctx context.Context, id uuid.UUID) (*models.Category, error) {
	cat, exists := m.categories[id]
	if !exists {
		return nil, errors.New("category not found")
	}
	return cat, nil
}

func (m *mockCategoryRepo) GetAll(ctx context.Context, filter *categoryDomain.CategoryFilterDTO, currentUserID uuid.UUID) ([]models.Category, int64, error) {
	var list []models.Category
	for _, c := range m.categories {
		list = append(list, *c)
	}
	return list, int64(len(list)), nil
}

func (m *mockCategoryRepo) Update(ctx context.Context, category *models.Category) error {
	m.categories[category.ID] = category
	return nil
}

func (m *mockCategoryRepo) Delete(ctx context.Context, id uuid.UUID) error {
	delete(m.categories, id)
	return nil
}

// MockGroupMemberRepo
type mockGroupMemberRepo struct {
	members map[string]*models.GroupMember
}

func (m *mockGroupMemberRepo) Create(ctx context.Context, member *models.GroupMember) error {
	return nil
}
func (m *mockGroupMemberRepo) GetByID(ctx context.Context, id uuid.UUID) (*models.GroupMember, error) {
	return nil, nil
}
func (m *mockGroupMemberRepo) GetMemberByGroupAndUser(ctx context.Context, groupID, userID uuid.UUID) (*models.GroupMember, error) {
	key := groupID.String() + ":" + userID.String()
	member, exists := m.members[key]
	if !exists {
		return nil, errors.New("member not found")
	}
	return member, nil
}
func (m *mockGroupMemberRepo) GetAll(ctx context.Context, filter *groupMemberDomain.GroupMemberFilterDTO) ([]models.GroupMember, int64, error) {
	return nil, 0, nil
}
func (m *mockGroupMemberRepo) Update(ctx context.Context, member *models.GroupMember) error {
	return nil
}
func (m *mockGroupMemberRepo) Delete(ctx context.Context, id uuid.UUID) error {
	return nil
}

func TestCategoryPermissions(t *testing.T) {
	ctx := context.Background()
	ownerID := uuid.New()
	memberID := uuid.New()
	nonMemberID := uuid.New()
	groupID := uuid.New()

	catRepo := &mockCategoryRepo{categories: make(map[uuid.UUID]*models.Category)}
	gmRepo := &mockGroupMemberRepo{
		members: map[string]*models.GroupMember{
			groupID.String() + ":" + ownerID.String(): {
				ID:      uuid.New(),
				GroupID: groupID,
				UserID:  ownerID,
				Role:    models.GroupRoleOwner,
				Status:  models.GroupMemberStatusActive,
			},
			groupID.String() + ":" + memberID.String(): {
				ID:      uuid.New(),
				GroupID: groupID,
				UserID:  memberID,
				Role:    models.GroupRoleMember,
				Status:  models.GroupMemberStatusActive,
			},
		},
	}

	uc := categoryUsecase.NewCategoryUsecase(catRepo, gmRepo)

	// 1. Non-member cannot create category for group
	_, err := uc.CreateCategory(ctx, &categoryDomain.CreateCategoryRequestDTO{
		OwnerType: models.OwnerTypeGroup,
		GroupID:   &groupID,
		Name:      "Food",
		Code:      "FOOD_GRP",
	}, nonMemberID)
	if err == nil {
		t.Fatalf("expected non-member to fail creating group category")
	}

	// 2. Member can create category for group
	createdCat, err := uc.CreateCategory(ctx, &categoryDomain.CreateCategoryRequestDTO{
		OwnerType: models.OwnerTypeGroup,
		GroupID:   &groupID,
		Name:      "Food",
		Code:      "FOOD_GRP",
	}, memberID)
	if err != nil {
		t.Fatalf("member should be allowed to create group category: %v", err)
	}

	// 3. Member can update group category (and code is immutable)
	updatedCat, err := uc.UpdateCategory(ctx, createdCat.ID, &categoryDomain.UpdateCategoryRequestDTO{
		Name: "Food & Drinks",
	}, memberID)
	if err != nil {
		t.Fatalf("member should be allowed to update group category: %v", err)
	}
	if updatedCat.Name != "Food & Drinks" || updatedCat.Code != "FOOD_GRP" {
		t.Fatalf("category update mismatch: Name=%s, Code=%s", updatedCat.Name, updatedCat.Code)
	}

	// 4. Non-member cannot update group category
	_, err = uc.UpdateCategory(ctx, createdCat.ID, &categoryDomain.UpdateCategoryRequestDTO{
		Name: "Hacked",
	}, nonMemberID)
	if err == nil {
		t.Fatalf("expected non-member update to fail")
	}

	// 5. Regular member cannot delete group category (only group owner can delete)
	err = uc.DeleteCategory(ctx, createdCat.ID, memberID)
	if err == nil {
		t.Fatalf("expected regular member delete to fail")
	}

	// 6. Owner can delete group category
	err = uc.DeleteCategory(ctx, createdCat.ID, ownerID)
	if err != nil {
		t.Fatalf("group owner should be able to delete group category: %v", err)
	}
}
