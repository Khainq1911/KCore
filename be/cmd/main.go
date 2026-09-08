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

	categoryDomain "personal-life/internal/modules/category/domain"
	categoryHttp "personal-life/internal/modules/category/delivery/http"
	categoryPostgres "personal-life/internal/modules/category/repository/postgres"
	categoryUsecase "personal-life/internal/modules/category/usecase"

	groupDomain "personal-life/internal/modules/group/domain"
	groupHttp "personal-life/internal/modules/group/delivery/http"
	groupPostgres "personal-life/internal/modules/group/repository/postgres"
	groupUsecase "personal-life/internal/modules/group/usecase"

	groupInvitationDomain "personal-life/internal/modules/group_invitation/domain"
	groupInvitationHttp "personal-life/internal/modules/group_invitation/delivery/http"
	groupInvitationPostgres "personal-life/internal/modules/group_invitation/repository/postgres"
	groupInvitationUsecase "personal-life/internal/modules/group_invitation/usecase"

	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	groupMemberHttp "personal-life/internal/modules/group_member/delivery/http"
	groupMemberPostgres "personal-life/internal/modules/group_member/repository/postgres"
	groupMemberUsecase "personal-life/internal/modules/group_member/usecase"

	transactionDomain "personal-life/internal/modules/transaction/domain"
	transactionHttp "personal-life/internal/modules/transaction/delivery/http"
	transactionPostgres "personal-life/internal/modules/transaction/repository/postgres"
	transactionUsecase "personal-life/internal/modules/transaction/usecase"

	budgetDomain "personal-life/internal/modules/budget/domain"
	budgetHttp "personal-life/internal/modules/budget/delivery/http"
	budgetPostgres "personal-life/internal/modules/budget/repository/postgres"
	budgetUsecase "personal-life/internal/modules/budget/usecase"

	institutionDomain "personal-life/internal/modules/institution/domain"
	institutionHttp "personal-life/internal/modules/institution/delivery/http"
	institutionPostgres "personal-life/internal/modules/institution/repository/postgres"
	institutionUsecase "personal-life/internal/modules/institution/usecase"

	accountDomain "personal-life/internal/modules/account/domain"
	accountHttp "personal-life/internal/modules/account/delivery/http"
	accountPostgres "personal-life/internal/modules/account/repository/postgres"
	accountUsecase "personal-life/internal/modules/account/usecase"

	cardDomain "personal-life/internal/modules/card/domain"
	cardHttp "personal-life/internal/modules/card/delivery/http"
	cardPostgres "personal-life/internal/modules/card/repository/postgres"
	cardUsecase "personal-life/internal/modules/card/usecase"

	goalDomain "personal-life/internal/modules/goal/domain"
	goalHttp "personal-life/internal/modules/goal/delivery/http"
	goalPostgres "personal-life/internal/modules/goal/repository/postgres"
	goalUsecase "personal-life/internal/modules/goal/usecase"

	uploadDomain "personal-life/internal/modules/upload/domain"
	uploadHttp "personal-life/internal/modules/upload/delivery/http"
	"personal-life/internal/shared/minio"

	"personal-life/internal/shared/casbin"
	"personal-life/internal/shared/middleware"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
)

func main() {
	// Load local dotenv files when running outside Docker. In containers,
	// environment variables injected by Compose take precedence.
	loadedEnv := false
	for _, envPath := range []string{".env", "be/.env"} {
		if err := godotenv.Load(envPath); err == nil {
			loadedEnv = true
		}
	}
	if !loadedEnv {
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
	allPermissions = append(allPermissions, categoryDomain.ModulePermissions...)
	allPermissions = append(allPermissions, transactionDomain.ModulePermissions...)
	allPermissions = append(allPermissions, groupDomain.ModulePermissions...)
	allPermissions = append(allPermissions, groupInvitationDomain.ModulePermissions...)
	allPermissions = append(allPermissions, groupMemberDomain.ModulePermissions...)
	allPermissions = append(allPermissions, budgetDomain.ModulePermissions...)
	allPermissions = append(allPermissions, institutionDomain.ModulePermissions...)
	allPermissions = append(allPermissions, accountDomain.ModulePermissions...)
	allPermissions = append(allPermissions, cardDomain.ModulePermissions...)
	allPermissions = append(allPermissions, goalDomain.ModulePermissions...)
	allPermissions = append(allPermissions, uploadDomain.ModulePermissions...)

	// Init MinIO Service
	minioSvc, err := minio.NewMinioService()
	if err != nil {
		log.Printf("⚠️ MinIO initialization failed: %v", err)
	}

	enforcer, err := casbin.SetupCasbin(db.DB, "config/casbin_model.conf")
	if err != nil {
		log.Fatalf("Could not initialize Casbin: %v", err)
	}

	groupEnforcer, err := casbin.SetupGroupCasbin(db.DB, "config/group_rbac_model.conf")
	if err != nil {
		log.Fatalf("Could not initialize Group Casbin: %v", err)
	}

	// Run seed data
	if *seedData {
		database.SeedData(db.DB)
	}

	// Run seed permission data
	if *seedPermission {
		database.SeedPermissions(db.DB, enforcer, allPermissions)
		database.SeedGroupPermissions(db.DB, groupEnforcer)
	}

	r := gin.Default()
	r.Use(middleware.CORSMiddleware())
	r.Use(middleware.ErrorHandler())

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
	rUsecase := roleUsecase.NewRoleUsecase(rRepo, enforcer)
	roleHttp.NewRoleHandler(apiV1, rUsecase)

	// Init Permission Module
	pRepo := permissionPostgres.NewPermissionRepository(db.DB)
	pUsecase := permissionUsecase.NewPermissionUsecase(pRepo, allPermissions, enforcer)
	permissionHttp.NewPermissionHandler(apiV1, pUsecase)

	// Init Group Member Module
	gmRepo := groupMemberPostgres.NewGroupMemberRepository(db.DB)
	gmUsecase := groupMemberUsecase.NewGroupMemberUsecase(gmRepo, groupEnforcer)
	groupMemberHttp.NewGroupMemberHandler(apiV1, gmUsecase)

	// Init Institution Module
	instRepo := institutionPostgres.NewInstitutionRepository(db.DB)
	instUsecase := institutionUsecase.NewInstitutionUsecase(instRepo)
	institutionHttp.NewInstitutionHandler(apiV1, instUsecase)

	// Init Account Module
	accRepo := accountPostgres.NewAccountRepository(db.DB)
	accUsecase := accountUsecase.NewAccountUsecase(accRepo, instRepo)
	accountHttp.NewAccountHandler(apiV1, accUsecase)

	// Init Category Module
	cRepo := categoryPostgres.NewCategoryRepository(db.DB)
	cUsecase := categoryUsecase.NewCategoryUsecase(cRepo, gmRepo)
	categoryHttp.NewCategoryHandler(apiV1, cUsecase)

	// Init Transaction Module
	tRepo := transactionPostgres.NewTransactionRepository(db.DB)
	tUsecase := transactionUsecase.NewTransactionUsecase(tRepo, cRepo, gmRepo, accRepo)
	transactionHttp.NewTransactionHandler(apiV1, tUsecase)

	// Init Budget Module
	bRepo := budgetPostgres.NewBudgetRepository(db.DB)
	bUsecase := budgetUsecase.NewBudgetUsecase(bRepo, cRepo, gmRepo)
	budgetHttp.NewBudgetHandler(apiV1, bUsecase)

	// Init Group Module
	gRepo := groupPostgres.NewGroupRepository(db.DB)
	gUsecase := groupUsecase.NewGroupUsecase(gRepo, gmRepo, accRepo, groupEnforcer)
	groupHttp.NewGroupHandler(apiV1, gUsecase, groupEnforcer)

	// Init Group Invitation Module
	giRepo := groupInvitationPostgres.NewGroupInvitationRepository(db.DB)
	giUsecase := groupInvitationUsecase.NewGroupInvitationUsecase(giRepo, gmRepo, groupEnforcer)
	groupInvitationHttp.NewGroupInvitationHandler(apiV1, giUsecase)

	// Init Card Module
	cardRepo := cardPostgres.NewCardRepository(db.DB)
	cardUsecase := cardUsecase.NewCardUsecase(cardRepo, accRepo)
	cardHttp.NewCardHandler(apiV1, cardUsecase)

	// Init Goal Module
	goalRepo := goalPostgres.NewGoalRepository(db.DB)
	gUC := goalUsecase.NewGoalUsecase(goalRepo, gmRepo, accRepo)
	goalHttp.NewGoalHandler(apiV1, gUC)

	// Init Upload Module (MinIO)
	if minioSvc != nil {
		uploadHttp.NewUploadHandler(apiV1, minioSvc)
	}

	r.GET("/ping", func(ctx *gin.Context) {
		ctx.JSON(http.StatusOK, gin.H{
			"message": "pong",
		})
	})

	r.Run(":8080")
}
