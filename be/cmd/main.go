package main

import (
	"log"
	"net/http"
	"os"
	"flag"

	"personal-life/internal/models"
	"personal-life/internal/shared/database"

	authHttp "personal-life/internal/modules/auth/delivery/http"
	authDomain "personal-life/internal/modules/auth/domain"
	authUsecase "personal-life/internal/modules/auth/usecase"
	permissionDomain "personal-life/internal/modules/permission/domain"
	roleDomain "personal-life/internal/modules/role/domain"
	userDomain "personal-life/internal/modules/user/domain"

	permissionHttp "personal-life/internal/modules/permission/delivery/http"
	permissionPostgres "personal-life/internal/modules/permission/repository/postgres"
	permissionUsecase "personal-life/internal/modules/permission/usecase"

	roleHttp "personal-life/internal/modules/role/delivery/http"
	rolePostgres "personal-life/internal/modules/role/repository/postgres"
	roleUsecase "personal-life/internal/modules/role/usecase"

	userHttp "personal-life/internal/modules/user/delivery/http"
	userPostgres "personal-life/internal/modules/user/repository/postgres"
	userUsecase "personal-life/internal/modules/user/usecase"

	"personal-life/internal/shared/casbin"
	"personal-life/internal/shared/middleware"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on environment variables")
	}

	seedData := flag.Bool("seed-data", false, "Seed initial data")
	seedPermission := flag.Bool("seed-permission", false, "Seed permission data")
	flag.Parse()

	db, err := database.NewDatabase()
	if err != nil {
		log.Fatalf("Could not initialize database: %v", err)
	}

	// Aggregate all permissions
	var allPermissions []models.Permission
	allPermissions = append(allPermissions, authDomain.ModulePermissions...)
	allPermissions = append(allPermissions, userDomain.ModulePermissions...)
	allPermissions = append(allPermissions, roleDomain.ModulePermissions...)
	allPermissions = append(allPermissions, permissionDomain.ModulePermissions...)

	enforcer, err := casbin.SetupCasbin(db.DB, "config/casbin_model.conf")
	if err != nil {
		log.Fatalf("Could not initialize Casbin: %v", err)
	}

	// Run seed data
	if *seedData {
		database.SeedData(db.DB)
	}

	// Run seed permission data
	if *seedPermission {
		database.SeedPermissions(db.DB, enforcer, allPermissions)
	}

	r := gin.Default()
	r.Use(middleware.CORSMiddleware())

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		panic("Please add JWT_SECRET in .env file")
	}

	jwtRefreshSecret := os.Getenv("JWT_REFRESH_SECRET")
	if jwtRefreshSecret == "" {
		panic("Please add JWT_REFRESH_SECRET in .env file")
	}

	// Public API group
	publicApiV1 := r.Group("/api/v1")

	// Init User Repo (needed by both Auth and User modules)
	uRepo := userPostgres.NewUserRepository(db.DB)

	// Init Auth Module (Public)
	aUsecase := authUsecase.NewAuthUsecase(uRepo, jwtSecret, jwtRefreshSecret)
	authHttp.NewAuthHandler(publicApiV1, aUsecase)

	// Protected API group
	apiV1 := r.Group("/api/v1")
	// Use JWT middleware to parse token and set user/role
	apiV1.Use(middleware.JWTMiddleware(jwtSecret))
	// Use Casbin middleware for authorization
	apiV1.Use(middleware.CasbinMiddleware(enforcer))

	// Init User Module
	uUsecase := userUsecase.NewUserUsecase(uRepo)
	userHttp.NewUserHandler(apiV1, uUsecase)

	// Init Role Module
	rRepo := rolePostgres.NewRoleRepository(db.DB)
	rUsecase := roleUsecase.NewRoleUsecase(rRepo)
	roleHttp.NewRoleHandler(apiV1, rUsecase)

	// Init Permission Module
	pRepo := permissionPostgres.NewPermissionRepository(db.DB)
	pUsecase := permissionUsecase.NewPermissionUsecase(pRepo, allPermissions, enforcer)
	permissionHttp.NewPermissionHandler(apiV1, pUsecase)

	r.GET("/ping", func(ctx *gin.Context) {
		ctx.JSON(http.StatusOK, gin.H{
			"message": "pong",
		})
	})

	r.Run(":8080")
}
