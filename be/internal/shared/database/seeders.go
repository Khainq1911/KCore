package database

import (
	"log"
	"os"

	"personal-life/internal/models"

	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

func SeedData(db *gorm.DB) {
	// Khởi tạo Role ADMIN
	adminRole := models.Role{
		Code: "ADMIN",
		Name: "Admin",
	}

	// Kiểm tra nếu role chưa tồn tại thì tạo mới
	if err := db.Where("code = ?", adminRole.Code).FirstOrCreate(&adminRole).Error; err != nil {
		log.Printf("❌ Failed to seed Admin role: %v\n", err)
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