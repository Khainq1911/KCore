package http

import (
	"net/http"

	"personal-life/internal/modules/auth/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
)

type AuthHandler struct {
	authUsecase domain.AuthUsecase
}

func NewAuthHandler(r *gin.Engine, authUsecase domain.AuthUsecase) {
	handler := &AuthHandler{
		authUsecase: authUsecase,
	}

	// auth routes
	authGroup := r.Group("/api/auth")
	{
		authGroup.POST("/login", handler.Login)
		authGroup.POST("/register", handler.Register)
	}
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req domain.LoginRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.authUsecase.Login(c.Request.Context(), &req)
	if err != nil {
		if err.Error() == "invalid email or password" {
			c.Error(errors.New(http.StatusUnauthorized, err.Error(), err))
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Login successful", res)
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
