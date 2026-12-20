package http

import (
	stdErrors "errors"
	"net/http"
	"strconv"

	"personal-life/internal/modules/auth/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	authUsecase domain.AuthUsecase
}

func NewAuthHandler(r *gin.RouterGroup, authUsecase domain.AuthUsecase) {
	handler := &AuthHandler{
		authUsecase: authUsecase,
	}

	r.POST("/login", handler.Login)
	r.POST("/google-login", handler.GoogleLogin)
	r.POST("/register", handler.Register)
	r.POST("/mfa/verify", handler.VerifyMFA)
}

func (h *AuthHandler) GoogleLogin(c *gin.Context) {
	noStore(c)
	var req domain.GoogleLoginRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.authUsecase.GoogleLogin(c.Request.Context(), &req)
	if err != nil {
		if handleSecurityError(c, err) {
			return
		}
		if err.Error() == "invalid Google identity token" || err.Error() == "account is inactive" {
			c.Error(errors.New(http.StatusUnauthorized, err.Error(), err))
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Google login successful", res)
}

func (h *AuthHandler) Login(c *gin.Context) {
	noStore(c)
	var req domain.LoginRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.authUsecase.Login(c.Request.Context(), &req)
	if err != nil {
		if handleSecurityError(c, err) {
			return
		}
		if err.Error() == "invalid email or password" || err.Error() == "account is inactive" {
			c.Error(errors.New(http.StatusUnauthorized, err.Error(), err))
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Login successful", res)
}

func handleSecurityError(c *gin.Context, err error) bool {
	var security *domain.SecurityError
	if !stdErrors.As(err, &security) {
		return false
	}
	if security.RetryAfter > 0 {
		c.Header("Retry-After", strconv.Itoa(security.RetryAfter))
	}
	response.Error(c, security.Status, security.Message)
	return true
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req domain.RegisterRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.authUsecase.Register(c.Request.Context(), &req)
	if err != nil {
		if err.Error() == "email already registered" {
			c.Error(errors.New(http.StatusConflict, err.Error(), err))
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Registration successful", res)
}
