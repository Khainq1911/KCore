package http

import (
	"net/http"
	"personal-life/internal/modules/transaction/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type TransactionHandler struct {
	TransactionUsecase domain.TransactionUsecase
}

func NewTransactionHandler(r *gin.RouterGroup, us domain.TransactionUsecase) {
	handler := &TransactionHandler{
		TransactionUsecase: us,
	}

	r.GET("/transactions", handler.GetAll)
	r.GET("/transactions/:id", handler.GetByID)
	r.POST("/transactions", handler.Create)
	r.PUT("/transactions/:id", handler.Update)
	r.DELETE("/transactions/:id", handler.Delete)
}

func (h *TransactionHandler) getUserID(c *gin.Context) (uuid.UUID, error) {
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

func (h *TransactionHandler) GetAll(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var filter domain.TransactionFilterDTO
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

	transactions, err := h.TransactionUsecase.GetAllTransactions(c.Request.Context(), &filter, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not an active member") || strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched transactions", transactions)
}

func (h *TransactionHandler) GetByID(c *gin.Context) {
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

	tx, err := h.TransactionUsecase.GetTransactionByID(c.Request.Context(), id, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched transaction", tx)
}

func (h *TransactionHandler) Create(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var req domain.CreateTransactionRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.TransactionUsecase.CreateTransaction(c.Request.Context(), &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not an active member") ||
			strings.Contains(err.Error(), "group_id is required") ||
			strings.Contains(err.Error(), "category not found") ||
			strings.Contains(err.Error(), "does not belong") ||
			strings.Contains(err.Error(), "account is required") ||
			strings.Contains(err.Error(), "account not found") ||
			strings.Contains(err.Error(), "account is not active") ||
			strings.Contains(err.Error(), "insufficient") ||
			strings.Contains(err.Error(), "exceed") ||
			strings.Contains(err.Error(), "category type") ||
			strings.Contains(err.Error(), "transaction document") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Transaction created successfully", res)
}

func (h *TransactionHandler) Update(c *gin.Context) {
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

	var req domain.UpdateTransactionRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.TransactionUsecase.UpdateTransaction(c.Request.Context(), id, &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "completed transactions cannot") {
			c.JSON(http.StatusConflict, gin.H{"status": "error", "code": http.StatusConflict, "message": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "only transaction owner") || strings.Contains(err.Error(), "not an active member") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "category not found") || strings.Contains(err.Error(), "does not belong") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Transaction updated successfully", res)
}

func (h *TransactionHandler) Delete(c *gin.Context) {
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

	if err := h.TransactionUsecase.DeleteTransaction(c.Request.Context(), id, currentUserID); err != nil {
		if strings.Contains(err.Error(), "completed transactions cannot") {
			c.JSON(http.StatusConflict, gin.H{"status": "error", "code": http.StatusConflict, "message": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "only transaction owner") || strings.Contains(err.Error(), "not an active member") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Transaction deleted successfully", nil)
}

