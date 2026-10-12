package http

import (
	"net/http"
	"personal-life/internal/modules/category/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CategoryHandler struct {
	CategoryUsecase domain.CategoryUsecase
}

func NewCategoryHandler(r *gin.RouterGroup, us domain.CategoryUsecase) {
	handler := &CategoryHandler{
		CategoryUsecase: us,
	}

	r.GET("/categories", handler.GetAll)
	r.GET("/categories/:id", handler.GetByID)
	r.POST("/categories", handler.Create)
	r.PUT("/categories/:id", handler.Update)
	r.DELETE("/categories/:id", handler.Delete)
}

func (h *CategoryHandler) getUserID(c *gin.Context) (uuid.UUID, error) {
	userIDVal, exists := c.Get("user_id")
	if !exists {
		return uuid.Nil, errors.ErrUnauthorized(nil)
	}
	if uid, ok := userIDVal.(uuid.UUID); ok {
		return uid, nil
	}
	if uidStr, okStr := userIDVal.(string); okStr {
		return uuid.Parse(uidStr)
	}
	return uuid.Nil, errors.ErrUnauthorized(nil)
}

func (h *CategoryHandler) GetAll(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var filter domain.CategoryFilterDTO
	if err := c.ShouldBindQuery(&filter); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if filter.Page <= 0 {
		filter.Page = 1
	}
	if filter.Limit <= 0 {
		filter.Limit = 10
	}

	categories, err := h.CategoryUsecase.GetAllCategories(c.Request.Context(), &filter, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not an active member") || strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched categories", categories)
}

func (h *CategoryHandler) GetByID(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	category, err := h.CategoryUsecase.GetCategoryByID(c.Request.Context(), id, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched category", category)
}

func (h *CategoryHandler) Create(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var req domain.CreateCategoryRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.CategoryUsecase.CreateCategory(c.Request.Context(), &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not an active member") || strings.Contains(err.Error(), "group_id is required") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Category created successfully", res)
}

func (h *CategoryHandler) Update(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	var req domain.UpdateCategoryRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.CategoryUsecase.UpdateCategory(c.Request.Context(), id, &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "only category owner") || strings.Contains(err.Error(), "not an active member") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Category updated successfully", res)
}

func (h *CategoryHandler) Delete(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.CategoryUsecase.DeleteCategory(c.Request.Context(), id, currentUserID); err != nil {
		if strings.Contains(err.Error(), "only category owner") || strings.Contains(err.Error(), "only group owner") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Category deleted successfully", nil)
}
