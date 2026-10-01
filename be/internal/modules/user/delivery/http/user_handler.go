package http

import (
	"net/http"
	"personal-life/internal/modules/user/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type UserHandler struct {
	UserUsecase domain.UserUsecase
}

func NewUserHandler(r *gin.RouterGroup, us domain.UserUsecase) {
	handler := &UserHandler{
		UserUsecase: us,
	}

	r.GET("/users/me", handler.GetMe)
	r.POST("/users/me/password", handler.ChangePassword)
	r.GET("/users", handler.GetAll)
	r.GET("/users/:id", handler.GetByID)
	r.GET("/users/:id/roles", handler.GetUserRoles)
	r.POST("/users", handler.Create)
	r.PUT("/users/:id", handler.Update)
	r.PUT("/users/:id/roles", handler.AssignRoles)
	r.DELETE("/users/:id", handler.Delete)
}

func (h *UserHandler) GetMe(c *gin.Context) {
	userIDStr, exists := c.Get("user_id")
	if !exists {
		c.Error(errors.ErrUnauthorized(nil))
		return
	}

	id, err := uuid.Parse(userIDStr.(string))
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	res, err := h.UserUsecase.GetMe(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Successfully fetched me", res)
}

func (h *UserHandler) ChangePassword(c *gin.Context) {
	userIDStr, exists := c.Get("user_id")
	if !exists {
		c.Error(errors.ErrUnauthorized(nil))
		return
	}

	id, err := uuid.Parse(userIDStr.(string))
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var req domain.ChangePasswordRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.UserUsecase.ChangePassword(c.Request.Context(), id, &req); err != nil {
		if err.Error() == "current password is incorrect" {
			c.Error(errors.New(http.StatusUnauthorized, err.Error(), err))
			return
		}
		if err.Error() == "new password must be at least 6 characters" || err.Error() == "new password must be different from current password" {
			c.Error(errors.ErrBadRequest(err))
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Password changed successfully", nil)
}

func (h *UserHandler) GetAll(c *gin.Context) {
	var query domain.GetUsersQueryDTO
	if err := c.ShouldBindQuery(&query); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	users, err := h.UserUsecase.GetAllUsers(c.Request.Context(), &query)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched users", users)
}

func (h *UserHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	user, err := h.UserUsecase.GetUserByID(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched user", user)
}

func (h *UserHandler) Create(c *gin.Context) {
	var req domain.CreateUserRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.UserUsecase.CreateUser(c.Request.Context(), &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "User created successfully", res)
}

func (h *UserHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	var req domain.UpdateUserRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.UserUsecase.UpdateUser(c.Request.Context(), id, &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "User updated successfully", res)
}

func (h *UserHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.UserUsecase.DeleteUser(c.Request.Context(), id); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "User deleted successfully", nil)
}

func (h *UserHandler) GetUserRoles(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	roles, err := h.UserUsecase.GetUserRoles(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Successfully fetched user roles", roles)
}

func (h *UserHandler) AssignRoles(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	var req domain.AssignUserRolesRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.UserUsecase.AssignRoles(c.Request.Context(), id, &req); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "User roles assigned successfully", nil)
}
