package pay2s

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"personal-life/internal/models"
)

var ModulePermissions = []models.Permission{
	{Code: "pay2s:link", Name: "Link Pay2S BankHub account", Path: "/api/v1/pay2s/link", Method: "POST"},
	{Code: "pay2s:callback", Name: "Verify Pay2S BankHub return", Path: "/api/v1/pay2s/callback", Method: "POST"},
	{Code: "pay2s:view", Name: "View Pay2S connections", Path: "/api/v1/pay2s/connections", Method: "GET"},
	{Code: "pay2s:refresh", Name: "Verify Pay2S bank connection", Path: "/api/v1/pay2s/connections/:id/refresh", Method: "POST"},
}

type Config struct{ AccessKey, SecretKey, ReturnURL, Environment, ApplicationID string }

func ConfigFromEnv() Config {
	access, secret := os.Getenv("PAY2S_ACCESS_KEY"), os.Getenv("PAY2S_SECRET_KEY")
	// Compatibility with BankHub keys previously stored in OAuth-named variables.
	if access == "" {
		access = os.Getenv("PAY2S_CLIENT_ID")
	}
	if secret == "" {
		secret = os.Getenv("PAY2S_CLIENT_SECRET")
	}
	env := os.Getenv("PAY2S_ENVIRONMENT")
	if env == "" {
		env = "production"
	}
	return Config{access, secret, os.Getenv("PAY2S_REDIRECT_URI"), env, os.Getenv("PAY2S_APPLICATION_ID")}
}

type Connection struct {
	ID                uuid.UUID `json:"id" gorm:"type:uuid;primaryKey"`
	UserID            uuid.UUID `json:"-"`
	AccountID         uuid.UUID `json:"account_id"`
	State             string    `json:"-"`
	CustomerReference string    `json:"-"`
	SessionID         string    `json:"-"`
	Environment       string    `json:"environment"`
	ApplicationID     string    `json:"-"`
	Status            string    `json:"status"`
	BankID            *string   `json:"bank_id"`
	HubAccountID      string    `json:"-"`
	BankName          string    `json:"bank_name"`
	AccountNumberMask string    `json:"account_number_mask"`
	ExpiresAt         time.Time `json:"expires_at"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"-"`
}

func (Connection) TableName() string { return "pay2s_bankhub_connections" }

type Service struct {
	db         *gorm.DB
	config     Config
	client     *http.Client
	baseURL    string
	mu         sync.Mutex
	token      string
	tokenUntil time.Time
}

func NewService(db *gorm.DB, config Config) *Service {
	base := "https://api-partner.pay2s.vn"
	if config.Environment == "uat" {
		base = "https://api-partner-uat.pay2s.vn"
	}
	return &Service{db: db, config: config, baseURL: base, client: &http.Client{Timeout: 15 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}}
}
func (s *Service) configured() error {
	if strings.TrimSpace(s.config.AccessKey) == "" {
		return errors.New("Thiếu PAY2S_ACCESS_KEY (Access Key trong BankHub → Thiết lập)")
	}
	if strings.TrimSpace(s.config.SecretKey) == "" {
		return errors.New("Thiếu PAY2S_SECRET_KEY (Secret Key trong BankHub → Thiết lập)")
	}
	if s.config.Environment != "production" && s.config.Environment != "uat" {
		return errors.New("PAY2S_ENVIRONMENT phải là production hoặc uat")
	}
	u, err := url.Parse(s.config.ReturnURL)
	if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return errors.New("PAY2S_REDIRECT_URI cần là URL HTTPS tới /account, đã lưu trong BankHub → Thiết lập")
	}
	if s.config.ApplicationID != "" && !regexp.MustCompile(`^[0-9]+$`).MatchString(s.config.ApplicationID) {
		return errors.New("PAY2S_APPLICATION_ID không hợp lệ")
	}
	return nil
}

type providerError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}
type envelope struct {
	Success bool            `json:"success"`
	Data    json.RawMessage `json:"data"`
	Error   providerError   `json:"error"`
}

type providerHTTPError struct {
	status  int
	message string
}

func (e *providerHTTPError) Error() string { return e.message }

func (s *Service) request(ctx context.Context, method, path, authorization string, body any, out any) error {
	var data io.Reader
	if body != nil {
		encoded, err := json.Marshal(body)
		if err != nil {
			return err
		}
		data = bytes.NewReader(encoded)
	}
	req, err := http.NewRequestWithContext(ctx, method, s.baseURL+path, data)
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Accept", "application/json")
	req.Header.Set("Authorization", authorization)
	res, err := s.client.Do(req)
	if err != nil {
		return errors.New("Không kết nối được Pay2S BankHub; hãy kiểm tra trạng thái trước khi thử tạo phiên mới")
	}
	defer res.Body.Close()
	var result envelope
	decodeErr := json.NewDecoder(io.LimitReader(res.Body, 1<<20)).Decode(&result)
	if res.StatusCode == 401 || result.Error.Code == "CREDENTIALS_INVALID" {
		return &providerHTTPError{res.StatusCode, "Pay2S BankHub từ chối Access Key/Secret Key; kiểm tra khóa và môi trường production/UAT"}
	}
	if res.StatusCode/100 != 2 || decodeErr != nil || !result.Success {
		return &providerHTTPError{res.StatusCode, fmt.Sprintf("Pay2S BankHub không chấp nhận yêu cầu (HTTP %d). Kiểm tra quyền tạo liên kết, gói dịch vụ và URL quay lại đã đăng ký", res.StatusCode)}
	}
	if out != nil {
		return json.Unmarshal(result.Data, out)
	}
	return nil
}

func (s *Service) accessToken(ctx context.Context) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.token != "" && time.Now().Before(s.tokenUntil) {
		return s.token, nil
	}
	var out struct {
		Token   string `json:"access_token"`
		Expires int    `json:"expires_in"`
	}
	auth := "Basic " + base64.StdEncoding.EncodeToString([]byte(s.config.AccessKey+":"+s.config.SecretKey))
	if err := s.request(ctx, "POST", "/v1/auth/authorize", auth, map[string]string{}, &out); err != nil {
		return "", err
	}
	if out.Token == "" || out.Expires <= 0 {
		return "", errors.New("Pay2S BankHub trả token không hợp lệ")
	}
	s.token = out.Token
	s.tokenUntil = time.Now().Add(time.Duration(out.Expires)*time.Second - 30*time.Second)
	return s.token, nil
}
func randomValue() string {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return base64.RawURLEncoding.EncodeToString(b)
}
func mask(v string) string {
	if len(v) <= 4 {
		return v
	}
	return strings.Repeat("*", len(v)-4) + v[len(v)-4:]
}
func identifier(raw json.RawMessage) string {
	var str string
	if json.Unmarshal(raw, &str) == nil {
		return str
	}
	var n json.Number
	if json.Unmarshal(raw, &n) == nil {
		return n.String()
	}
	return ""
}
func (s *Service) account(ctx context.Context, user, account uuid.UUID) error {
	var a models.Account
	return s.db.WithContext(ctx).Where("id = ? AND user_id = ? AND is_active = ?", account, user, true).First(&a).Error
}

type Link struct {
	ID          uuid.UUID `json:"id"`
	SessionID   string    `json:"session_id"`
	HostedURL   string    `json:"hosted_link_url"`
	Environment string    `json:"environment"`
}

func (s *Service) start(ctx context.Context, user, account uuid.UUID) (*Link, error) {
	if err := s.configured(); err != nil {
		return nil, err
	}
	if err := s.account(ctx, user, account); err != nil {
		return nil, errors.New("Không tìm thấy Account đang hoạt động của bạn")
	}
	row := Connection{ID: uuid.New(), UserID: user, AccountID: account, State: randomValue(), CustomerReference: "user_" + user.String(), Status: "creating", Environment: s.config.Environment, ApplicationID: s.config.ApplicationID, ExpiresAt: time.Now().Add(15 * time.Minute)}
	if err := s.db.WithContext(ctx).Create(&row).Error; err != nil {
		return nil, errors.New("Account đã liên kết hoặc đang có phiên xử lý. Hãy kiểm tra trạng thái phiên hiện tại")
	}
	token, err := s.accessToken(ctx)
	if err != nil {
		s.db.WithContext(ctx).Model(&row).Update("status", "failed")
		return nil, err
	}
	payload := map[string]string{"customer_reference": row.CustomerReference, "purpose": "LINK_BANK_ACCOUNT", "return_url": s.config.ReturnURL, "state": row.State}
	if s.config.ApplicationID != "" {
		payload["application_id"] = s.config.ApplicationID
	}
	var out struct {
		SessionID   string `json:"session_id"`
		Environment string `json:"environment"`
		Expires     int    `json:"expires_in"`
		URL         string `json:"hosted_link_url"`
	}
	if err = s.request(ctx, "POST", "/v1/bankhub/link-sessions", "Bearer "+token, payload, &out); err != nil {
		status := "uncertain"
		var rejected *providerHTTPError
		if errors.As(err, &rejected) && rejected.status >= 400 && rejected.status < 500 && rejected.status != 408 && rejected.status != 409 {
			status = "failed"
		}
		s.db.WithContext(ctx).Model(&row).Update("status", status)
		return nil, err
	}
	expectedHost := "merchant.pay2s.vn"
	if s.config.Environment == "uat" {
		expectedHost = "merchants-uat.pay2s.vn"
	}
	u, parseErr := url.Parse(out.URL)
	if parseErr != nil || u.Scheme != "https" || u.Host != expectedHost || u.User != nil || out.SessionID == "" || out.Environment != s.config.Environment || out.Expires <= 0 {
		s.db.WithContext(ctx).Model(&row).Update("status", "uncertain")
		return nil, errors.New("Pay2S trả phiên liên kết không hợp lệ hoặc sai môi trường")
	}
	if err = s.db.WithContext(ctx).Model(&row).Updates(map[string]any{"session_id": out.SessionID, "status": "pending", "expires_at": time.Now().Add(time.Duration(out.Expires) * time.Second)}).Error; err != nil {
		return nil, errors.New("Không lưu được phiên liên kết; hãy kiểm tra trạng thái trước khi tạo lại")
	}
	return &Link{row.ID, out.SessionID, out.URL, out.Environment}, nil
}
func (s *Service) verify(ctx context.Context, user uuid.UUID, row Connection) (*Connection, error) {
	if row.UserID != user || row.Environment != s.config.Environment || row.ApplicationID != s.config.ApplicationID {
		return nil, errors.New("Phiên không thuộc người dùng hoặc môi trường hiện tại")
	}
	if err := s.account(ctx, user, row.AccountID); err != nil {
		return nil, errors.New("Account không còn hoạt động")
	}
	if row.Status == "linked" {
		return &row, nil
	}
	if row.SessionID == "" {
		return nil, errors.New("Chưa có mã phiên để đối soát. Kiểm tra lịch sử BankHub trên Pay2S trước khi tạo lại")
	}
	token, err := s.accessToken(ctx)
	if err != nil {
		return nil, err
	}
	path := "/v1/bankhub/link-sessions/" + url.PathEscape(row.SessionID)
	if row.ApplicationID != "" {
		path += "?application_id=" + url.QueryEscape(row.ApplicationID)
	}
	var result struct {
		SessionID   string `json:"session_id"`
		Customer    string `json:"customer_reference"`
		Purpose     string `json:"purpose"`
		Status      string `json:"status"`
		Environment string `json:"environment"`
		Account     *struct {
			ID        json.RawMessage `json:"id"`
			BankID    json.RawMessage `json:"user_bank_id"`
			BankCode  string          `json:"bank_code"`
			Number    string          `json:"account_number"`
			Simulated json.RawMessage `json:"simulated"`
		} `json:"account"`
	}
	if err = s.request(ctx, "GET", path, "Bearer "+token, nil, &result); err != nil {
		return nil, err
	}
	if result.SessionID != row.SessionID || result.Customer != row.CustomerReference || result.Purpose != "LINK_BANK_ACCOUNT" || result.Environment != row.Environment {
		return nil, errors.New("Kết quả BankHub không khớp phiên liên kết")
	}
	if result.Status != "connected" {
		status := "pending"
		switch result.Status {
		case "cancelled", "failed", "expired", "revoked", "uncertain":
			status = result.Status
		case "created", "sending", "awaiting_otp", "verifying":
		default:
			return nil, errors.New("Trạng thái BankHub chưa được hỗ trợ")
		}
		if err = s.db.WithContext(ctx).Model(&row).Where("status <> ?", "linked").Update("status", status).Error; err != nil {
			return nil, err
		}
		if err = s.db.WithContext(ctx).First(&row, "id = ?", row.ID).Error; err != nil {
			return nil, err
		}
		return &row, nil
	}
	if result.Account == nil {
		return nil, errors.New("Phiên hoàn tất nhưng chưa có dữ liệu ngân hàng; hãy kiểm tra lại")
	}
	bankID, hubID := identifier(result.Account.BankID), identifier(result.Account.ID)
	if bankID == "" || bankID == "0" || hubID == "" || result.Account.BankCode == "" || result.Account.Number == "" {
		return nil, errors.New("Kết quả ngân hàng thiếu thông tin")
	}
	if row.Environment == "production" && string(result.Account.Simulated) != "" && string(result.Account.Simulated) != "0" && string(result.Account.Simulated) != "false" && string(result.Account.Simulated) != "null" {
		return nil, errors.New("Không chấp nhận tài khoản giả lập trong production")
	}
	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var a models.Account
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).Where("id = ? AND user_id = ? AND is_active = ?", row.AccountID, user, true).First(&a).Error; err != nil {
			return err
		}
		return tx.Model(&row).Updates(map[string]any{"status": "linked", "bank_id": bankID, "hub_account_id": hubID, "bank_name": result.Account.BankCode, "account_number_mask": mask(result.Account.Number)}).Error
	})
	if err != nil {
		return nil, errors.New("Không lưu được liên kết; ngân hàng có thể đã gắn với Account khác")
	}
	if err = s.db.WithContext(ctx).First(&row, "id = ?", row.ID).Error; err != nil {
		return nil, err
	}
	return &row, nil
}
func currentUser(c *gin.Context) uuid.UUID {
	v, _ := c.Get("user_id")
	if id, ok := v.(uuid.UUID); ok {
		return id
	}
	id, _ := uuid.Parse(fmt.Sprint(v))
	return id
}
func respondError(c *gin.Context, err error) { c.JSON(400, gin.H{"message": err.Error()}) }
func NewHandler(r *gin.RouterGroup, s *Service) {
	r.POST("/pay2s/link", func(c *gin.Context) {
		var body struct {
			AccountID uuid.UUID `json:"account_id" binding:"required"`
		}
		if c.ShouldBindJSON(&body) != nil {
			respondError(c, errors.New("Chọn Account cần liên kết"))
			return
		}
		link, err := s.start(c.Request.Context(), currentUser(c), body.AccountID)
		if err != nil {
			respondError(c, err)
			return
		}
		c.Header("Cache-Control", "no-store")
		c.JSON(200, gin.H{"data": link})
	})
	r.GET("/pay2s/connections", func(c *gin.Context) {
		rows := []Connection{}
		if err := s.db.WithContext(c.Request.Context()).Where("user_id = ? AND environment = ? AND application_id = ?", currentUser(c), s.config.Environment, s.config.ApplicationID).Order("created_at DESC").Find(&rows).Error; err != nil {
			c.JSON(500, gin.H{"message": "Không tải được danh sách kết nối"})
			return
		}
		c.JSON(200, gin.H{"data": rows})
	})
	refresh := func(c *gin.Context, byState bool) {
		var row Connection
		q := s.db.WithContext(c.Request.Context()).Where("user_id = ? AND environment = ? AND application_id = ?", currentUser(c), s.config.Environment, s.config.ApplicationID)
		if byState {
			var b struct {
				State string `json:"state"`
			}
			if c.ShouldBindJSON(&b) != nil || b.State == "" {
				c.Status(400)
				return
			}
			q = q.Where("state = ?", b.State)
		} else {
			id, err := uuid.Parse(c.Param("id"))
			if err != nil {
				c.Status(400)
				return
			}
			q = q.Where("id = ?", id)
		}
		if q.First(&row).Error != nil {
			c.JSON(404, gin.H{"message": "Không tìm thấy phiên liên kết của bạn"})
			return
		}
		out, err := s.verify(c.Request.Context(), currentUser(c), row)
		if err != nil {
			respondError(c, err)
			return
		}
		c.JSON(200, gin.H{"data": out})
	}
	r.POST("/pay2s/callback", func(c *gin.Context) { refresh(c, true) })
	r.POST("/pay2s/connections/:id/refresh", func(c *gin.Context) { refresh(c, false) })
}
