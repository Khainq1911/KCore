package database

import (
	"log"
	"os"
	"strings"

	"personal-life/internal/models"

	"github.com/casbin/casbin/v3"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

func SeedData(db *gorm.DB) {
	// Khởi tạo các role hệ thống.
	adminRole := models.Role{
		Code: "ADMIN",
		Name: "Admin",
	}
	userRole := models.Role{
		Code: "USER",
		Name: "User",
	}

	// Kiểm tra nếu role chưa tồn tại thì tạo mới
	if err := db.Where("code = ?", adminRole.Code).FirstOrCreate(&adminRole).Error; err != nil {
		log.Printf("❌ Failed to seed Admin role: %v\n", err)
		return
	}
	if err := db.Where("code = ?", userRole.Code).FirstOrCreate(&userRole).Error; err != nil {
		log.Printf("❌ Failed to seed User role: %v\n", err)
		return
	}

	// Lấy mật khẩu từ biến môi trường
	adminPassword := os.Getenv("ADMIN_PASSWORD")
	if adminPassword == "" {
		log.Fatal("❌ ADMIN_PASSWORD environment variable is required for seeding Admin user")
	}

	// Mã hóa mật khẩu bằng bcrypt
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(adminPassword), bcrypt.DefaultCost)
	if err != nil {
		log.Printf("❌ Failed to hash admin password: %v\n", err)
		return
	}

	// Khởi tạo User ADMIN
	adminUser := models.User{
		Email:    "admin@admin.com",
		Name:     "Administrator",
		Password: string(hashedPassword),
	}

	// Kiểm tra nếu user chưa tồn tại thì tạo mới
	if err := db.Where("email = ?", adminUser.Email).First(&models.User{}).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			if err := db.Create(&adminUser).Error; err != nil {
				log.Printf("❌ Failed to seed Admin user: %v\n", err)
				return
			}
			log.Println("✅ Admin user seeded successfully")
		} else {
			log.Printf("❌ Error checking Admin user: %v\n", err)
			return
		}
	} else {
		// Nếu đã tồn tại, ta có thể bỏ qua hoặc cập nhật password, ở đây ta lấy ra user
		db.Where("email = ?", adminUser.Email).First(&adminUser)
	}

	// Gán role ADMIN cho User
	// Đảm bảo quan hệ user_roles được cập nhật
	if err := db.Model(&adminUser).Association("Roles").Append(&adminRole); err != nil {
		log.Printf("❌ Failed to assign Admin role to Admin user: %v\n", err)
		return
	}
}

func SeedPermissions(db *gorm.DB, enforcer *casbin.Enforcer, permissions []models.Permission) {
	// Fetch all existing permissions
	var allExisting []models.Permission
	db.Find(&allExisting)

	incomingMap := make(map[string]bool)
	for _, p := range permissions {
		key := p.Path + "::" + p.Method
		incomingMap[key] = true
	}

	var idsToDelete []uuid.UUID
	for _, p := range allExisting {
		key := p.Path + "::" + p.Method
		if !incomingMap[key] {
			idsToDelete = append(idsToDelete, p.ID)
			enforcer.RemoveFilteredPolicy(1, p.Path, p.Method)
		}
	}

	if len(idsToDelete) > 0 {
		db.Exec("DELETE FROM role_permissions WHERE permission_id IN ?", idsToDelete)
		db.Where("id IN ?", idsToDelete).Delete(&models.Permission{})
		log.Printf("🗑️ Deleted %d obsolete permissions\n", len(idsToDelete))
	}

	if len(permissions) == 0 {
		enforcer.SavePolicy()
		return
	}

	err := db.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "path"}, {Name: "method"}},
		DoUpdates: clause.AssignmentColumns([]string{"code", "name", "status", "updated_at"}),
	}).Create(&permissions).Error

	if err != nil {
		log.Printf("❌ Failed to seed permissions: %v\n", err)
		return
	}

	// Fetch all permissions to get their IDs
	var permsFromDB []models.Permission
	paths := make([]string, len(permissions))
	for i, p := range permissions {
		paths[i] = p.Path
	}
	db.Where("path IN ?", paths).Find(&permsFromDB)

	// Assign to ADMIN role in DB
	var adminRole models.Role
	if err := db.Where("code = ?", "ADMIN").First(&adminRole).Error; err == nil {
		db.Model(&adminRole).Association("Permissions").Replace(&permsFromDB)
	}

	// Assign to ADMIN role in Casbin
	enforcer.RemoveFilteredPolicy(0, "ADMIN")
	for _, p := range permissions {
		enforcer.AddPolicy("ADMIN", p.Path, p.Method)
	}

	// USER receives application permissions but not access-management permissions.
	var userRole models.Role
	if err := db.Where("code = ?", "USER").First(&userRole).Error; err == nil {
		userPermissions := make([]models.Permission, 0, len(permsFromDB))
		for _, permission := range permsFromDB {
			if isUserPermission(permission) {
				userPermissions = append(userPermissions, permission)
			}
		}
		if err := db.Model(&userRole).Association("Permissions").Replace(&userPermissions); err != nil {
			log.Printf("❌ Failed to assign User permissions: %v\n", err)
		}
		enforcer.RemoveFilteredPolicy(0, "USER")
		for _, permission := range userPermissions {
			enforcer.AddPolicy("USER", permission.Path, permission.Method)
		}
	}
	enforcer.SavePolicy()

	log.Println("✅ Permissions seeded and granted to ADMIN and USER successfully")
}

func isUserPermission(permission models.Permission) bool {
	if permission.Path == "/api/v1/users/me" || permission.Path == "/api/v1/users/me/password" {
		return true
	}
	return permission.Path != "/api/v1/users" &&
		!strings.HasPrefix(permission.Path, "/api/v1/users/") &&
		!strings.HasPrefix(permission.Path, "/api/v1/roles") &&
		!strings.HasPrefix(permission.Path, "/api/v1/permissions")
}

func SeedGroupPermissions(db *gorm.DB, groupEnforcer *casbin.Enforcer) {
	// Define base permissions for group roles
	// 1. OWNER permissions
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id", "DELETE")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/deposit", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/members", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/members", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/members/:memberId", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/members/:memberId", "DELETE")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/invitations", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/invitations", "POST")
	// Owner - Categories
	groupEnforcer.AddPolicy("owner", "/api/v1/categories", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/categories", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/categories/:id", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/categories/:id", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/categories/:id", "DELETE")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/categories", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/categories", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/categories/:categoryId", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/categories/:categoryId", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/categories/:categoryId", "DELETE")
	// Owner - Transactions
	groupEnforcer.AddPolicy("owner", "/api/v1/transactions", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/transactions", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/transactions/:id", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/transactions/:id", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/transactions/:id", "DELETE")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/transactions", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/transactions", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/transactions/:transactionId", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/transactions/:transactionId", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/transactions/:transactionId", "DELETE")
	// Owner - Budgets
	groupEnforcer.AddPolicy("owner", "/api/v1/budgets", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/budgets", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/budgets/:id", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/budgets/:id/transactions", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/budgets/:id", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/budgets/:id", "DELETE")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/budgets", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/budgets", "POST")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/budgets/:budgetId", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/budgets/:budgetId/transactions", "GET")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/budgets/:budgetId", "PUT")
	groupEnforcer.AddPolicy("owner", "/api/v1/groups/:id/budgets/:budgetId", "DELETE")

	// 2. ADMIN permissions
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/deposit", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/members", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/members", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/members/:memberId", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/invitations", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/invitations", "POST")
	// Admin - Categories
	groupEnforcer.AddPolicy("admin", "/api/v1/categories", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/categories", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/categories/:id", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/categories/:id", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/categories/:id", "DELETE")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/categories", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/categories", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/categories/:categoryId", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/categories/:categoryId", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/categories/:categoryId", "DELETE")
	// Admin - Transactions
	groupEnforcer.AddPolicy("admin", "/api/v1/transactions", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/transactions", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/transactions/:id", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/transactions/:id", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/transactions/:id", "DELETE")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/transactions", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/transactions", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/transactions/:transactionId", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/transactions/:transactionId", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/transactions/:transactionId", "DELETE")
	// Admin - Budgets
	groupEnforcer.AddPolicy("admin", "/api/v1/budgets", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/budgets", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/budgets/:id", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/budgets/:id/transactions", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/budgets/:id", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/budgets/:id", "DELETE")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/budgets", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/budgets", "POST")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/budgets/:budgetId", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/budgets/:budgetId/transactions", "GET")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/budgets/:budgetId", "PUT")
	groupEnforcer.AddPolicy("admin", "/api/v1/groups/:id/budgets/:budgetId", "DELETE")

	// 3. MEMBER permissions
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/deposit", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/members", "GET")
	// Member - Categories
	groupEnforcer.AddPolicy("member", "/api/v1/categories", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/categories", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/categories/:id", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/categories/:id", "PUT")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/categories", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/categories", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/categories/:categoryId", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/categories/:categoryId", "PUT")
	// Member - Transactions
	groupEnforcer.AddPolicy("member", "/api/v1/transactions", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/transactions", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/transactions/:id", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/transactions/:id", "PUT")
	groupEnforcer.AddPolicy("member", "/api/v1/transactions/:id", "DELETE")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/transactions", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/transactions", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/transactions/:transactionId", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/transactions/:transactionId", "PUT")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/transactions/:transactionId", "DELETE")
	// Member - Budgets
	groupEnforcer.AddPolicy("member", "/api/v1/budgets", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/budgets", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/budgets/:id", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/budgets/:id/transactions", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/budgets/:id", "PUT")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/budgets", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/budgets", "POST")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/budgets/:budgetId", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/budgets/:budgetId/transactions", "GET")
	groupEnforcer.AddPolicy("member", "/api/v1/groups/:id/budgets/:budgetId", "PUT")

	// Sync existing group_members into Casbin
	var members []models.GroupMember
	if err := db.Find(&members).Error; err != nil {
		log.Printf("❌ Failed to fetch group_members for seeding: %v\n", err)
		return
	}

	count := 0
	for _, member := range members {
		// Only add if it doesn't already exist (AddGroupingPolicy handles this internally, returning false if it exists)
		added, _ := groupEnforcer.AddGroupingPolicy(member.UserID.String(), string(member.Role), member.GroupID.String())
		if added {
			count++
		}
	}

	groupEnforcer.SavePolicy()

	log.Printf("✅ Group Permissions seeded and %d missing grouping policies added successfully\n", count)
}
