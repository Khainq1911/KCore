package http

import (
	"net/http"
	"personal-life/internal/modules/permission/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type PermissionHandler struct {
	PermissionUsecase domain.PermissionUsecase
}

func NewPermissionHandler(r *gin.RouterGroup, us domain.PermissionUsecase) {
	handler := &PermissionHandler{
		PermissionUsecase: us,
	}

	r.GET("/permissions", handler.GetAll)
	r.GET("/permissions/:id", handler.GetByID)
	r.POST("/permissions", handler.Create)
	r.PUT("/permissions/:id", handler.Update)
	r.DELETE("/permissions/:id", handler.Delete)
	r.POST("/permissions/sync", handler.SyncPermissions)
}

func (h *PermissionHandler) GetAll(c *gin.Context) {
	var query domain.GetPermissionsQueryDTO
	if err := c.ShouldBindQuery(&query); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.PermissionUsecase.GetAllPermissions(c.Request.Context(), &query)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched permissions", res)
}

func (h *PermissionHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	permission, err := h.PermissionUsecase.GetPermissionByID(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched permission", permission)
}

func (h *PermissionHandler) Create(c *gin.Context) {
	var req domain.CreatePermissionRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.PermissionUsecase.CreatePermission(c.Request.Context(), &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Permission created successfully", res)
}

func (h *PermissionHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	var req domain.UpdatePermissionRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.PermissionUsecase.UpdatePermission(c.Request.Context(), id, &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Permission updated successfully", res)
}

func (h *PermissionHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.PermissionUsecase.DeletePermission(c.Request.Context(), id); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Permission deleted successfully", nil)
}

func (h *PermissionHandler) SyncPermissions(c *gin.Context) {
	if err := h.PermissionUsecase.SyncPermissions(c.Request.Context()); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Permissions synced successfully", nil)
}
