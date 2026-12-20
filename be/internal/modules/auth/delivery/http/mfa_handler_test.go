package http

import (
	"context"
	"encoding/json"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"net/http/httptest"
	"personal-life/internal/modules/auth/domain"
	"strings"
	"testing"
)

type authStub struct {
	domain.AuthUsecase
	err error
	id  uuid.UUID
}

func (s *authStub) Login(context.Context, *domain.LoginRequestDTO) (*domain.LoginResponseDTO, error) {
	return &domain.LoginResponseDTO{MFARequired: true, ChallengeToken: "challenge", ExpiresIn: 300}, s.err
}
func (s *authStub) GoogleLogin(context.Context, *domain.GoogleLoginRequestDTO) (*domain.LoginResponseDTO, error) {
	return &domain.LoginResponseDTO{MFARequired: true, ChallengeToken: "challenge", ExpiresIn: 300}, s.err
}
func (s *authStub) VerifyMFA(context.Context, *domain.MFAVerifyRequest) (*domain.LoginResponseDTO, error) {
	return &domain.LoginResponseDTO{Token: "access", RefreshToken: "refresh"}, s.err
}
func (s *authStub) MFAStatus(_ context.Context, id uuid.UUID) (*domain.MFAStatus, error) {
	s.id = id
	return &domain.MFAStatus{Enabled: true, RecoveryCodesRemaining: 10}, s.err
}

func TestAuthenticationResponses(t *testing.T) {
	gin.SetMode(gin.TestMode)
	for _, test := range []struct {
		path, body string
		err        error
		want       int
		retry      string
	}{
		{"/login", `{"email":"user@example.com","password":"secret"}`, nil, 200, ""},
		{"/google-login", `{"id_token":"google"}`, nil, 200, ""},
		{"/login", `{"email":"user@example.com","password":"secret"}`, domain.Locked(123), 429, "123"},
		{"/login", `{"email":"user@example.com","password":"secret"}`, &domain.SecurityError{Status: 503, Message: "unavailable"}, 503, ""},
		{"/mfa/verify", `{"challenge_token":"challenge","code":"123456"}`, nil, 200, ""},
		{"/mfa/verify", `{"challenge_token":"challenge","code":"123456"}`, domain.Unauthorized(), 401, ""},
		{"/mfa/verify", `{}`, nil, 400, ""},
	} {
		t.Run(test.path+test.retry+test.body, func(t *testing.T) {
			router := gin.New()
			NewAuthHandler(router.Group("/api/v1"), &authStub{err: test.err})
			request := httptest.NewRequest("POST", "/api/v1"+test.path, strings.NewReader(test.body))
			request.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			router.ServeHTTP(w, request)
			if w.Code != test.want || w.Header().Get("Retry-After") != test.retry || w.Header().Get("Cache-Control") != "no-store" {
				t.Fatalf("status=%d headers=%v body=%s", w.Code, w.Header(), w.Body.String())
			}
			if test.want == 200 && test.path != "/mfa/verify" {
				var result struct {
					Data map[string]interface{} `json:"data"`
				}
				if err := json.Unmarshal(w.Body.Bytes(), &result); err != nil {
					t.Fatal(err)
				}
				if result.Data["mfa_required"] != true || result.Data["token"] != nil || result.Data["refresh_token"] != nil {
					t.Fatal("challenge leaked session tokens", result.Data)
				}
			}
		})
	}
}
func TestSelfServiceUsesSessionIdentityWithoutAdminRole(t *testing.T) {
	gin.SetMode(gin.TestMode)
	id := uuid.New()
	stub := &authStub{}
	router := gin.New()
	group := router.Group("/api/v1")
	group.Use(func(c *gin.Context) { c.Set("user_id", id.String()); c.Next() })
	NewMFASelfServiceHandler(group, stub)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest("GET", "/api/v1/users/me/mfa?user_id="+uuid.NewString(), nil))
	if w.Code != 200 || stub.id != id {
		t.Fatalf("status %d identity %s", w.Code, stub.id)
	}
	router = gin.New()
	NewMFASelfServiceHandler(router.Group("/api/v1"), stub)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest("GET", "/api/v1/users/me/mfa", nil))
	if w.Code != 401 {
		t.Fatal("missing identity accepted")
	}
}
