package main

import (
	"context"
	"flag"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"personal-life/internal/models"
	"personal-life/internal/shared/database"

	"github.com/redis/go-redis/v9"
	authHttp "personal-life/internal/modules/auth/delivery/http"
	authDomain "personal-life/internal/modules/auth/domain"
	authPostgres "personal-life/internal/modules/auth/repository/postgres"
	authUsecase "personal-life/internal/modules/auth/usecase"
	permissionDomain "personal-life/internal/modules/permission/domain"
	roleDomain "personal-life/internal/modules/role/domain"
	userDomain "personal-life/internal/modules/user/domain"
	"personal-life/internal/shared/loginlimit"

	permissionHttp "personal-life/internal/modules/permission/delivery/http"
	permissionPostgres "personal-life/internal/modules/permission/repository/postgres"
	permissionUsecase "personal-life/internal/modules/permission/usecase"

	roleHttp "personal-life/internal/modules/role/delivery/http"
	rolePostgres "personal-life/internal/modules/role/repository/postgres"
	roleUsecase "personal-life/internal/modules/role/usecase"

	userHttp "personal-life/internal/modules/user/delivery/http"
	userPostgres "personal-life/internal/modules/user/repository/postgres"
	userUsecase "personal-life/internal/modules/user/usecase"

	categoryHttp "personal-life/internal/modules/category/delivery/http"
	categoryDomain "personal-life/internal/modules/category/domain"
	categoryPostgres "personal-life/internal/modules/category/repository/postgres"
	categoryUsecase "personal-life/internal/modules/category/usecase"

	groupHttp "personal-life/internal/modules/group/delivery/http"
	groupDomain "personal-life/internal/modules/group/domain"
	groupPostgres "personal-life/internal/modules/group/repository/postgres"
	groupUsecase "personal-life/internal/modules/group/usecase"

	groupInvitationHttp "personal-life/internal/modules/group_invitation/delivery/http"
	groupInvitationDomain "personal-life/internal/modules/group_invitation/domain"
	groupInvitationPostgres "personal-life/internal/modules/group_invitation/repository/postgres"
	groupInvitationUsecase "personal-life/internal/modules/group_invitation/usecase"

	groupMemberHttp "personal-life/internal/modules/group_member/delivery/http"
	groupMemberDomain "personal-life/internal/modules/group_member/domain"
	groupMemberPostgres "personal-life/internal/modules/group_member/repository/postgres"
	groupMemberUsecase "personal-life/internal/modules/group_member/usecase"

	transactionHttp "personal-life/internal/modules/transaction/delivery/http"
	transactionDomain "personal-life/internal/modules/transaction/domain"
	transactionPostgres "personal-life/internal/modules/transaction/repository/postgres"
	transactionUsecase "personal-life/internal/modules/transaction/usecase"

	budgetHttp "personal-life/internal/modules/budget/delivery/http"
	budgetDomain "personal-life/internal/modules/budget/domain"
	budgetPostgres "personal-life/internal/modules/budget/repository/postgres"
	budgetUsecase "personal-life/internal/modules/budget/usecase"

	institutionHttp "personal-life/internal/modules/institution/delivery/http"
	institutionDomain "personal-life/internal/modules/institution/domain"
	institutionPostgres "personal-life/internal/modules/institution/repository/postgres"
	institutionUsecase "personal-life/internal/modules/institution/usecase"

	accountHttp "personal-life/internal/modules/account/delivery/http"
	accountDomain "personal-life/internal/modules/account/domain"
	accountPostgres "personal-life/internal/modules/account/repository/postgres"
	accountUsecase "personal-life/internal/modules/account/usecase"

	cardHttp "personal-life/internal/modules/card/delivery/http"
	cardDomain "personal-life/internal/modules/card/domain"
	cardPostgres "personal-life/internal/modules/card/repository/postgres"
	cardUsecase "personal-life/internal/modules/card/usecase"

	goalHttp "personal-life/internal/modules/goal/delivery/http"
	goalDomain "personal-life/internal/modules/goal/domain"
	goalPostgres "personal-life/internal/modules/goal/repository/postgres"
	goalUsecase "personal-life/internal/modules/goal/usecase"

	uploadHttp "personal-life/internal/modules/upload/delivery/http"
	uploadDomain "personal-life/internal/modules/upload/domain"
	"personal-life/internal/shared/minio"

	commentHttp "personal-life/internal/modules/comment/delivery/http"
	commentDomain "personal-life/internal/modules/comment/domain"
	commentPostgres "personal-life/internal/modules/comment/repository/postgres"
	commentUsecase "personal-life/internal/modules/comment/usecase"
	dashboardHttp "personal-life/internal/modules/dashboard/delivery/http"
	dashboardDomain "personal-life/internal/modules/dashboard/domain"
	dashboardPostgres "personal-life/internal/modules/dashboard/repository/postgres"
	dashboardUsecase "personal-life/internal/modules/dashboard/usecase"
	documentHttp "personal-life/internal/modules/document/delivery/http"
	documentDomain "personal-life/internal/modules/document/domain"
	documentPostgres "personal-life/internal/modules/document/repository/postgres"
	documentUsecase "personal-life/internal/modules/document/usecase"
	jobHttp "personal-life/internal/modules/job/delivery/http"
	jobDomain "personal-life/internal/modules/job/domain"
	jobPostgres "personal-life/internal/modules/job/repository/postgres"
	jobService "personal-life/internal/modules/job/service"
	jobUsecase "personal-life/internal/modules/job/usecase"
	receiptHttp "personal-life/internal/modules/receipt/delivery/http"
	receiptDomain "personal-life/internal/modules/receipt/domain"
	receiptService "personal-life/internal/modules/receipt/service"
	"personal-life/internal/shared/casbin"
	sharedMail "personal-life/internal/shared/mail"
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
	allPermissions = append(allPermissions, receiptDomain.ModulePermissions...)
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
	allPermissions = append(allPermissions, documentDomain.ModulePermissions...)
	allPermissions = append(allPermissions, commentDomain.ModulePermissions...)
	allPermissions = append(allPermissions, jobDomain.ModulePermissions...)
	allPermissions = append(allPermissions, dashboardDomain.ModulePermissions...)

	// Init MinIO Service
	minioSvc, err := minio.NewMinioService()
	if err != nil {
		log.Printf("⚠️ MinIO initialization failed: %v", err)
	}

	mailSvc, mailErr := sharedMail.NewFromEnv()
	if mailErr != nil {
		log.Printf("Email notifications disabled: %v", mailErr)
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

	// Seed mode is used by the one-shot Docker Compose seed service.
	// Do not start the HTTP server after the requested seed operations finish.
	/* if *seedData || *seedPermission {
		return
	} */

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
	redisURL := os.Getenv("REDIS_URL")
	if redisURL == "" {
		redisURL = "redis://localhost:6379/0"
	}
	redisOptions, err := redis.ParseURL(redisURL)
	if err != nil {
		log.Fatal("Invalid REDIS_URL")
	}
	redisOptions.DialTimeout = 2 * time.Second
	redisOptions.ReadTimeout = 2 * time.Second
	redisOptions.WriteTimeout = 2 * time.Second
	redisOptions.MaxRetries = -1
	redisClient := redis.NewClient(redisOptions)
	defer redisClient.Close()
	aUsecase, err := authUsecase.NewSecureAuthUsecase(uRepo, jwtSecret, jwtRefreshSecret, os.Getenv("GOOGLE_CLIENT_ID"), authUsecase.SecurityConfig{
		Repository: authPostgres.NewSecurityRepository(db.DB), Limiter: loginlimit.New(redisClient), EncryptionKey: os.Getenv("MFA_ENCRYPTION_KEY"),
		DummyPasswordHash: os.Getenv("DUMMY_BCRYPT_HASH"),
	})
	if err != nil {
		log.Fatal(err)
	}
	authHttp.NewAuthHandler(publicApiV1, aUsecase)
	selfService := r.Group("/api/v1")
	selfService.Use(middleware.JWTMiddleware(jwtSecret, uRepo))
	authHttp.NewMFASelfServiceHandler(selfService, aUsecase)

	// Protected API group
	apiV1 := r.Group("/api/v1")
	// Use JWT middleware to parse token and set user/role
	apiV1.Use(middleware.JWTMiddleware(jwtSecret, uRepo))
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
	tUsecase := transactionUsecase.NewTransactionUsecase(tRepo, cRepo, gmRepo, accRepo, uRepo, minioSvc, mailSvc)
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
	giUsecase := groupInvitationUsecase.NewGroupInvitationUsecase(giRepo, gmRepo, gRepo, uRepo, groupEnforcer, mailSvc)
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

	// Init Document module
	documentRepo := documentPostgres.NewDocumentRepository(db.DB)
	documentUC := documentUsecase.NewDocumentUsecase(documentRepo)
	documentHttp.NewDocumentHandler(apiV1, documentUC)
	commentRepo := commentPostgres.NewCommentRepository(db.DB)
	commentUC := commentUsecase.NewCommentUsecase(commentRepo)
	commentHttp.NewCommentHandler(apiV1, commentUC)

	// Init Job module
	jobRepo := jobPostgres.NewJobRepository(db.DB)
	jobUC := jobUsecase.NewJobUsecase(jobRepo)
	jobHttp.NewJobHandler(apiV1, jobUC)
	schedulerCtx, cancelScheduler := context.WithCancel(context.Background())
	defer cancelScheduler()
	go jobService.NewAlertScheduler(jobRepo, mailSvc).Start(schedulerCtx)

	// Init Dashboard module
	dashboardRepo := dashboardPostgres.NewDashboardRepository(db.DB)
	dashboardUC := dashboardUsecase.NewDashboardUsecase(dashboardRepo)
	dashboardHttp.NewDashboardHandler(apiV1, dashboardUC)

	// Init receipt extraction module (Gemini)
	receiptExtractor, receiptErr := receiptService.NewGeminiExtractor(context.Background(), os.Getenv("GEMINI_API_KEY"), os.Getenv("GEMINI_MODEL"))
	if receiptErr != nil {
		log.Printf("Receipt extraction disabled: %v", receiptErr)
	}
	receiptHttp.NewReceiptHandler(apiV1, receiptExtractor)

	r.GET("/ping", func(ctx *gin.Context) {
		ctx.JSON(http.StatusOK, gin.H{
			"message": "pong",
		})
	})

	server := &http.Server{
		Addr:    ":8080",
		Handler: r,
	}

	go func() {
		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Printf("HTTP server error: %v", err)
		}
	}()

	stopCtx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	<-stopCtx.Done()

	log.Println("Shutting down server...")
	cancelScheduler()

	shutdownCtx, cancelShutdown := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancelShutdown()
	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("Server shutdown error: %v", err)
	}
}
