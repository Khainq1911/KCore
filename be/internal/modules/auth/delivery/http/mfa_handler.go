package http

import (
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"net/http"
	"personal-life/internal/modules/auth/domain"
	"personal-life/internal/shared/response"
)

func NewMFASelfServiceHandler(r *gin.RouterGroup, usecase domain.AuthUsecase) {
	h := &AuthHandler{authUsecase: usecase}
	r.GET("/users/me/mfa", h.MFAStatus)
	r.POST("/users/me/mfa/setup", h.SetupMFA)
	for _, action := range []string{"enable", "disable", "recovery-codes"} {
		action := action
		r.POST("/users/me/mfa/"+action, func(c *gin.Context) { h.ManageMFA(c, action) })
	}
}
func mfaError(c *gin.Context, err error) {
	if !handleSecurityError(c, err) {
		response.Error(c, 500, "Không thể xử lý MFA. Vui lòng thử lại.")
	}
}
func selfID(c *gin.Context) (uuid.UUID, bool) {
	id, err := uuid.Parse(c.GetString("user_id"))
	if err != nil {
		response.Error(c, 401, "Phiên đăng nhập không hợp lệ")
		return uuid.Nil, false
	}
	return id, true
}
func noStore(c *gin.Context) { c.Header("Cache-Control", "no-store") }
func (h *AuthHandler) VerifyMFA(c *gin.Context) {
	noStore(c)
	var req domain.MFAVerifyRequest
	if c.ShouldBindJSON(&req) != nil {
		response.Error(c, 400, "Dữ liệu xác thực không hợp lệ")
		return
	}
	result, err := h.authUsecase.VerifyMFA(c.Request.Context(), &req)
	if err != nil {
		mfaError(c, err)
		return
	}
	response.Success(c, http.StatusOK, "Đăng nhập thành công", result)
}
func (h *AuthHandler) MFAStatus(c *gin.Context) {
	noStore(c)
	id, ok := selfID(c)
	if !ok {
		return
	}
	result, err := h.authUsecase.MFAStatus(c.Request.Context(), id)
	if err != nil {
		mfaError(c, err)
		return
	}
	response.Success(c, 200, "Trạng thái MFA", result)
}
func (h *AuthHandler) SetupMFA(c *gin.Context) {
	noStore(c)
	id, ok := selfID(c)
	if !ok {
		return
	}
	result, err := h.authUsecase.SetupMFA(c.Request.Context(), id)
	if err != nil {
		mfaError(c, err)
		return
	}
	response.Success(c, 200, "Thiết lập MFA", result)
}
func (h *AuthHandler) ManageMFA(c *gin.Context, action string) {
	noStore(c)
	id, ok := selfID(c)
	if !ok {
		return
	}
	var proof domain.MFAProof
	if c.ShouldBindJSON(&proof) != nil {
		response.Error(c, 400, "Dữ liệu xác thực không hợp lệ")
		return
	}
	codes, err := h.authUsecase.ManageMFA(c.Request.Context(), id, action, proof)
	if err != nil {
		mfaError(c, err)
		return
	}
	response.Success(c, 200, "Cập nhật MFA thành công", gin.H{"recovery_codes": codes})
}
