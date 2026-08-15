package http

import (
	"net/http"
	"personal-life/internal/modules/role/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type RoleHandler struct {
	RoleUsecase domain.RoleUsecase
}

func NewRoleHandler(r *gin.RouterGroup, us domain.RoleUsecase) {
	handler := &RoleHandler{
		RoleUsecase: us,
	}

	r.GET("/roles", handler.GetAll)
	r.GET("/roles/:id", handler.GetByID)
	r.POST("/roles", handler.Create)
	r.PUT("/roles/:id", handler.Update)
	r.DELETE("/roles/:id", handler.Delete)
}

func (h *RoleHandler) GetAll(c *gin.Context) {
	var query domain.GetRolesQueryDTO
	if err := c.ShouldBindQuery(&query); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	roles, err := h.RoleUsecase.GetAllRoles(c.Request.Context(), &query)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched roles", roles)
}

func (h *RoleHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	role, err := h.RoleUsecase.GetRoleByID(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched role", role)
}

func (h *RoleHandler) Create(c *gin.Context) {
	var req domain.CreateRoleRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.RoleUsecase.CreateRole(c.Request.Context(), &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Role created successfully", res)
}

func (h *RoleHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	var req domain.UpdateRoleRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.RoleUsecase.UpdateRole(c.Request.Context(), id, &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Role updated successfully", res)
}

func (h *RoleHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.RoleUsecase.DeleteRole(c.Request.Context(), id); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Role deleted successfully", nil)
}
