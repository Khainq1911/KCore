package http

import (
	"net/http"
	"strings"
	"personal-life/internal/modules/budget/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type BudgetHandler struct {
	BudgetUsecase domain.BudgetUsecase
}

func NewBudgetHandler(r *gin.RouterGroup, us domain.BudgetUsecase) {
	handler := &BudgetHandler{
		BudgetUsecase: us,
	}

	r.GET("/budgets", handler.GetAll)
	r.GET("/budgets/:id", handler.GetByID)
	r.GET("/budgets/:id/transactions", handler.GetBudgetTransactions)
	r.POST("/budgets", handler.Create)
	r.PUT("/budgets/:id", handler.Update)
	r.DELETE("/budgets/:id", handler.Delete)
}

func (h *BudgetHandler) getUserID(c *gin.Context) (uuid.UUID, error) {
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

func (h *BudgetHandler) GetAll(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var filter domain.BudgetFilterDTO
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

	budgets, err := h.BudgetUsecase.GetAllBudgets(c.Request.Context(), &filter, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not an active member") || strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched budgets", budgets)
}

func (h *BudgetHandler) GetByID(c *gin.Context) {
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

	budget, err := h.BudgetUsecase.GetBudgetByID(c.Request.Context(), id, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched budget", budget)
}

func (h *BudgetHandler) GetBudgetTransactions(c *gin.Context) {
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

	var filter domain.BudgetTransactionsFilterDTO
	if err := c.ShouldBindQuery(&filter); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	result, err := h.BudgetUsecase.GetBudgetTransactions(c.Request.Context(), id, &filter, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched budget transactions", result)
}

func (h *BudgetHandler) Create(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var req domain.CreateBudgetRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.BudgetUsecase.CreateBudget(c.Request.Context(), &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not an active member") ||
			strings.Contains(err.Error(), "group_id is required") ||
			strings.Contains(err.Error(), "cannot be before") ||
			strings.Contains(err.Error(), "required when scope_type") ||
			strings.Contains(err.Error(), "greater than 0") ||
			strings.Contains(err.Error(), "invalid") ||
			strings.Contains(err.Error(), "not found") ||
			strings.Contains(err.Error(), "does not belong") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Budget created successfully", res)
}

func (h *BudgetHandler) Update(c *gin.Context) {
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

	var req domain.UpdateBudgetRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.BudgetUsecase.UpdateBudget(c.Request.Context(), id, &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "only budget owner") || strings.Contains(err.Error(), "not an active member") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "cannot be before") ||
			strings.Contains(err.Error(), "greater than 0") ||
			strings.Contains(err.Error(), "invalid") ||
			strings.Contains(err.Error(), "not found") ||
			strings.Contains(err.Error(), "does not belong") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Budget updated successfully", res)
}

func (h *BudgetHandler) Delete(c *gin.Context) {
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

	if err := h.BudgetUsecase.DeleteBudget(c.Request.Context(), id, currentUserID); err != nil {
		if strings.Contains(err.Error(), "only budget owner") ||
			strings.Contains(err.Error(), "only group owner or admin") ||
			strings.Contains(err.Error(), "not an active member") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Budget deleted successfully", nil)
}
