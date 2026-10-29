package pay2s

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/glebarez/sqlite"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func testService(t *testing.T) (*Service, uuid.UUID, uuid.UUID) {
	t.Helper()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		t.Fatal(err)
	}
	sqlDB, _ := db.DB()
	sqlDB.SetMaxOpenConns(1)
	t.Cleanup(func() { sqlDB.Close() })
	if err = db.AutoMigrate(&Connection{}); err != nil {
		t.Fatal(err)
	}
	for _, sql := range []string{"CREATE TABLE accounts (id TEXT PRIMARY KEY, user_id TEXT, is_active BOOLEAN)", "CREATE UNIQUE INDEX active_account ON pay2s_bankhub_connections(account_id,environment) WHERE status IN ('creating','pending','uncertain','linked')", "CREATE UNIQUE INDEX linked_bank ON pay2s_bankhub_connections(environment,application_id,bank_id) WHERE status = 'linked'"} {
		if err = db.Exec(sql).Error; err != nil {
			t.Fatal(err)
		}
	}
	user, account := uuid.New(), uuid.New()
	if err = db.Exec("INSERT INTO accounts VALUES (?, ?, ?)", account, user, true).Error; err != nil {
		t.Fatal(err)
	}
	return NewService(db, Config{AccessKey: "access-key", SecretKey: "secret-key", ReturnURL: "https://web.example/account", Environment: "production"}), user, account
}
func fixtureServer(t *testing.T, s *Service, user uuid.UUID, status, environment string, simulated int) *httptest.Server {
	t.Helper()
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/v1/auth/authorize":
			if r.Method != "POST" || r.Header.Get("Authorization") != "Basic "+base64.StdEncoding.EncodeToString([]byte("access-key:secret-key")) {
				t.Error("incorrect Partner authentication")
			}
			w.Write([]byte(`{"success":true,"data":{"access_token":"partner-private","expires_in":3600}}`))
		case "/v1/bankhub/link-sessions":
			if r.Header.Get("Authorization") != "Bearer partner-private" {
				t.Error("incorrect Bearer token")
			}
			var b map[string]string
			json.NewDecoder(r.Body).Decode(&b)
			if b["customer_reference"] != "user_"+user.String() || b["purpose"] != "LINK_BANK_ACCOUNT" || b["state"] == "" || b["return_url"] != s.config.ReturnURL {
				t.Error("incorrect or untrusted session payload")
			}
			host := "merchant.pay2s.vn"
			if environment == "uat" {
				host = "merchants-uat.pay2s.vn"
			}
			json.NewEncoder(w).Encode(map[string]any{"success": true, "data": map[string]any{"session_id": "fixture-session", "environment": environment, "expires_in": 900, "hosted_link_url": "https://" + host + "/bankhub/connect#token=temporary-session"}})
		case "/v1/bankhub/link-sessions/fixture-session":
			json.NewEncoder(w).Encode(map[string]any{"success": true, "data": map[string]any{"session_id": "fixture-session", "customer_reference": "user_" + user.String(), "purpose": "LINK_BANK_ACCOUNT", "status": status, "environment": environment, "account": map[string]any{"id": 12, "user_bank_id": "100", "bank_code": "ACB", "account_number": "0012345678", "simulated": simulated}}})
		default:
			w.WriteHeader(501)
		}
	}))
	s.baseURL = server.URL
	return server
}
func TestPartnerLinkingAndVerification(t *testing.T) {
	s, user, account := testService(t)
	server := fixtureServer(t, s, user, "connected", "production", 0)
	defer server.Close()
	ctx := context.Background()
	if _, err := s.start(ctx, uuid.New(), account); err == nil {
		t.Fatal("accepted someone else's Account")
	}
	link, err := s.start(ctx, user, account)
	if err != nil {
		t.Fatal(err)
	}
	u, _ := url.Parse(link.HostedURL)
	if u.Host != "merchant.pay2s.vn" {
		t.Fatal("wrong Hosted Link host")
	}
	var row Connection
	if err = s.db.First(&row, "id = ?", link.ID).Error; err != nil {
		t.Fatal(err)
	}
	if row.Status != "pending" {
		t.Fatal("creation must not mark Account linked")
	}
	if _, err = s.start(ctx, user, account); err == nil {
		t.Fatal("accepted duplicate active session")
	}
	if _, err = s.verify(ctx, uuid.New(), row); err == nil {
		t.Fatal("accepted someone else's session")
	}
	result, err := s.verify(ctx, user, row)
	if err != nil {
		t.Fatal(err)
	}
	if result.Status != "linked" || result.BankID == nil || *result.BankID != "100" || result.HubAccountID != "12" || result.AccountNumberMask != "******5678" || result.AccountID != account {
		t.Fatalf("incorrect binding: %+v", result)
	}
	visible, _ := json.Marshal(result)
	for _, private := range []string{"partner-private", row.State, "fixture-session", "0012345678", "secret-key"} {
		if strings.Contains(string(visible), private) {
			t.Fatal("private provider data exposed")
		}
	}
	if _, err = s.verify(ctx, user, *result); err != nil {
		t.Fatal("repeat verification must be safe")
	}
}
func TestProviderPendingAndEnvironmentIsolation(t *testing.T) {
	for _, tc := range []struct {
		name, status, env string
		simulated         int
		wantError         bool
	}{
		{"pending", "awaiting_otp", "production", 0, false}, {"simulated-production", "connected", "production", 1, true}, {"uat", "connected", "uat", 1, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s, user, account := testService(t)
			s.config.Environment = tc.env
			server := fixtureServer(t, s, user, tc.status, tc.env, tc.simulated)
			defer server.Close()
			link, err := s.start(context.Background(), user, account)
			if err != nil {
				t.Fatal(err)
			}
			var row Connection
			s.db.First(&row, "id = ?", link.ID)
			result, err := s.verify(context.Background(), user, row)
			if tc.wantError {
				if err == nil {
					t.Fatal("accepted simulated production result")
				}
				return
			}
			if err != nil {
				t.Fatal(err)
			}
			expected := "linked"
			if tc.status != "connected" {
				expected = "pending"
			}
			if result.Status != expected {
				t.Fatal("incorrect verified status")
			}
		})
	}
}
func TestCallbackOwnershipAndUntrustedBrowserStatus(t *testing.T) {
	s, user, account := testService(t)
	server := fixtureServer(t, s, user, "awaiting_otp", "production", 0)
	defer server.Close()
	link, err := s.start(context.Background(), user, account)
	if err != nil {
		t.Fatal(err)
	}
	var row Connection
	s.db.First(&row, "id = ?", link.ID)
	invoke := func(owner uuid.UUID) int {
		router := gin.New()
		group := router.Group("/api/v1")
		group.Use(func(c *gin.Context) { c.Set("user_id", owner); c.Next() })
		NewHandler(group, s)
		body, _ := json.Marshal(map[string]string{"state": row.State, "status": "connected", "bank_id": "forged"})
		req := httptest.NewRequest("POST", "/api/v1/pay2s/callback", bytes.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		out := httptest.NewRecorder()
		router.ServeHTTP(out, req)
		return out.Code
	}
	if invoke(uuid.New()) != 404 {
		t.Fatal("accepted wrong user callback")
	}
	if invoke(user) != 200 {
		t.Fatal("owner callback failed")
	}
	s.db.First(&row, "id = ?", row.ID)
	if row.Status != "pending" || row.BankID != nil {
		t.Fatal("trusted browser-supplied success")
	}
}
func TestConfigurationAndProviderFailure(t *testing.T) {
	t.Setenv("PAY2S_ACCESS_KEY", "")
	t.Setenv("PAY2S_SECRET_KEY", "")
	t.Setenv("PAY2S_CLIENT_ID", "legacy-bankhub-key")
	t.Setenv("PAY2S_CLIENT_SECRET", "legacy-bankhub-secret")
	t.Setenv("PAY2S_ENVIRONMENT", "")
	t.Setenv("PAY2S_REDIRECT_URI", "https://web.example/account")
	c := ConfigFromEnv()
	if c.AccessKey != "legacy-bankhub-key" || c.Environment != "production" {
		t.Fatal("existing BankHub configuration not supported")
	}
	s := NewService(nil, c)
	if err := s.configured(); err != nil {
		t.Fatal(err)
	}
	s.config.ReturnURL = "http://localhost:3000/account"
	if err := s.configured(); err == nil || !strings.Contains(err.Error(), "PAY2S_REDIRECT_URI") {
		t.Fatal("invalid return URL not explained")
	}
	s, user, account := testService(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(401)
		w.Write([]byte(`{"success":false,"error":{"code":"CREDENTIALS_INVALID","message":"private upstream body"}}`))
	}))
	defer server.Close()
	s.baseURL = server.URL
	if _, err := s.start(context.Background(), user, account); err == nil || strings.Contains(err.Error(), "private upstream") {
		t.Fatal("auth failure not handled safely")
	}
	var row Connection
	s.db.First(&row)
	if row.Status != "failed" {
		t.Fatal("failed authentication blocked future attempts")
	}
}
func TestPostmanSimulation(t *testing.T) {
	endpoint := os.Getenv("PAY2S_SIMULATION_URL")
	if endpoint == "" {
		t.Skip("set PAY2S_SIMULATION_URL for local Postman simulation")
	}
	s, user, account := testService(t)
	s.baseURL = endpoint
	link, err := s.start(context.Background(), user, account)
	if err != nil {
		t.Fatal(err)
	}
	var row Connection
	s.db.First(&row, "id = ?", link.ID)
	result, err := s.verify(context.Background(), user, row)
	if err != nil {
		t.Fatal(err)
	}
	if result.Status != "linked" || result.BankID == nil || *result.BankID != "100" {
		t.Fatal("simulation did not link Account")
	}
}
