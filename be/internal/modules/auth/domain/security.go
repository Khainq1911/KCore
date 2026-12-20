package domain

import (
	"context"
	"fmt"
	"time"
)

type SecurityError struct {
	Status     int
	Message    string
	RetryAfter int
}

func (e *SecurityError) Error() string { return e.Message }
func Locked(seconds int) error {
	return &SecurityError{429, fmt.Sprintf("Tạm khóa đăng nhập. Vui lòng thử lại sau %d giây.", seconds), seconds}
}
func Unauthorized() error {
	return &SecurityError{Status: 401, Message: "Thông tin xác thực không hợp lệ hoặc đã hết hạn"}
}

type LoginLimiter interface {
	Check(context.Context, string) error
	Finish(context.Context, string, bool) error
}

type MFAProof struct {
	Code         string `json:"code" binding:"max=128"`
	RecoveryCode string `json:"recovery_code" binding:"max=128"`
}
type MFAVerifyRequest struct {
	ChallengeToken string `json:"challenge_token" binding:"required,max=128"`
	MFAProof
}
type MFASetup struct {
	Secret     string    `json:"secret"`
	OTPAuthURI string    `json:"otpauth_uri"`
	ExpiresAt  time.Time `json:"expires_at"`
}
type MFAStatus struct {
	Enabled                bool  `json:"enabled"`
	RecoveryCodesRemaining int64 `json:"recovery_codes_remaining"`
}
