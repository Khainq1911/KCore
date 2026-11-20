package http

import (
	"encoding/json"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/casbin/casbin/v3"
	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/google/uuid"
	"gorm.io/gorm"

	"personal-life/internal/models"
	"personal-life/internal/modules/comment/domain"
	"personal-life/internal/modules/comment/repository/postgres"
	"personal-life/internal/modules/comment/usecase"
	"personal-life/internal/shared/middleware"
)

func TestReadAnotherAuthorsComment(t *testing.T) {
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{IgnoreRelationshipsWhenMigrating: true})
	if err != nil {
		t.Fatal(err)
	}
	conn, err := db.DB()
	if err != nil {
		t.Fatal(err)
	}
	conn.SetMaxOpenConns(1)
	t.Cleanup(func() { conn.Close() })
	if err := db.AutoMigrate(&models.Comment{}, &models.Document{}, &models.User{}); err != nil {
		t.Fatal(err)
	}

	auth, err := casbin.NewEnforcer("../../../../../config/casbin_model.conf")
	if err != nil {
		t.Fatal(err)
	}
	for _, p := range domain.ModulePermissions {
		if _, err := auth.AddPolicy("member", p.Path, p.Method); err != nil {
			t.Fatal(err)
		}
	}
	r := gin.New()
	group := r.Group("/api/v1")
	group.Use(func(c *gin.Context) {
		id := c.GetHeader("X-Test-User")
		if id == "" {
			middleware.JWTMiddleware("", nil)(c)
			return
		}
		c.Set("user_id", id)
		c.Set("roles", []string{"member"})
	}, middleware.CasbinMiddleware(auth))
	NewCommentHandler(group, usecase.NewCommentUsecase(postgres.NewCommentRepository(db)))

	const base = "/api/v1/comments"
	request := func(method, path, user, body string, status int) domain.Response {
		t.Helper()
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		req.Header.Set("X-Test-User", user)
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != status {
			t.Fatalf("%s %s: got %d, want %d: %s", method, path, w.Code, status, w.Body.String())
		}
		var result struct{ Data domain.Response }
		if err := json.Unmarshal(w.Body.Bytes(), &result); err != nil {
			t.Fatal(err)
		}
		return result.Data
	}
	author, reader := uuid.NewString(), uuid.NewString()
	if err := db.Create(&models.User{ID: uuid.MustParse(author), Name: "Author", Email: "author@example.test", Password: "test"}).Error; err != nil {
		t.Fatal(err)
	}
	created := request("POST", base, author, `{"comment":"original","star":5,"images":[{"name":"photo","link":"/photo"}]}`, 201)
	path := base + "/" + created.ID.String()
	request("PUT", path, reader, `{"comment":"changed","images":[]}`, 404)
	request("DELETE", path, reader, "", 404)
	read := request("GET", path, reader, "", 200)
	if read.CreatedByName != "Author" || read.CreatedBy.String() != author || read.Comment != "original" || len(read.Images) != 1 || read.Images[0].Link != "/photo" {
		t.Fatalf("unexpected comment: %+v", read)
	}
	request("GET", path, "", "", 401)
	request("GET", base+"/invalid", reader, "", 400)
	edited := request("PUT", path, author, `{"comment":"edited","images":[]}`, 200)
	if edited.Comment != "edited" || len(edited.Images) != 0 {
		t.Fatalf("unexpected edit: %+v", edited)
	}
	request("DELETE", path, author, "", 200)
	request("GET", path, reader, "", 404)
}
