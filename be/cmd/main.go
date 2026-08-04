package main

import (
	"log"
	"net/http"
	"os"

	"personal-life/internal/shared/database"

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

	db, err := database.NewDatabase()
	if err != nil {
		log.Fatalf("Could not initialize database: %v", err)
	}

	// Chạy seed data
	database.SeedData(db.DB)

	enforcer, err := casbin.SetupCasbin(db.DB, "config/casbin_model.conf")
	if err != nil {
		log.Fatalf("Could not initialize Casbin: %v", err)
	}

	r := gin.Default()

	apiV1 := r.Group("/api/v1")
	// Use JWT middleware to parse token and set user/role
	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		panic("Please add JWT_SECRET in .env file")
	}
	apiV1.Use(middleware.JWTMiddleware(jwtSecret))
	// Use Casbin middleware for authorization
	apiV1.Use(middleware.CasbinMiddleware(enforcer))

	// Init User Module
	uRepo := userPostgres.NewUserRepository(db.DB)
	uUsecase := userUsecase.NewUserUsecase(uRepo)
	userHttp.NewUserHandler(apiV1, uUsecase)

	// Init Role Module
	rRepo := rolePostgres.NewRoleRepository(db.DB)
	rUsecase := roleUsecase.NewRoleUsecase(rRepo)
	roleHttp.NewRoleHandler(apiV1, rUsecase)

	// Init Permission Module
	pRepo := permissionPostgres.NewPermissionRepository(db.DB)
	pUsecase := permissionUsecase.NewPermissionUsecase(pRepo)
	permissionHttp.NewPermissionHandler(apiV1, pUsecase)

	r.GET("/ping", func(ctx *gin.Context) {
		ctx.JSON(http.StatusOK, gin.H{
			"message": "pong",
		})
	})

	r.Run(":8080")
}
