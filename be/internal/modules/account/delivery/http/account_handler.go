package http

import (
	"net/http"
	"strings"
	"personal-life/internal/modules/account/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AccountHandler struct {
	AccountUsecase domain.AccountUsecase
}

func NewAccountHandler(r *gin.RouterGroup, us domain.AccountUsecase) {
	handler := &AccountHandler{
		AccountUsecase: us,
	}

	r.GET("/accounts", handler.GetAll)
	r.GET("/accounts/:id", handler.GetByID)
	r.POST("/accounts", handler.Create)
	r.PUT("/accounts/:id", handler.Update)
	r.DELETE("/accounts/:id", handler.Delete)
}

func (h *AccountHandler) getUserID(c *gin.Context) (uuid.UUID, error) {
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

func (h *AccountHandler) GetAll(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var filter domain.AccountFilterDTO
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

	accounts, err := h.AccountUsecase.GetAllAccounts(c.Request.Context(), &filter, currentUserID)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched accounts", accounts)
}

func (h *AccountHandler) GetByID(c *gin.Context) {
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

	account, err := h.AccountUsecase.GetAccountByID(c.Request.Context(), id, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched account", account)
}

func (h *AccountHandler) Create(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var req domain.CreateAccountRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.AccountUsecase.CreateAccount(c.Request.Context(), &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "not found") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusCreated, "Successfully created account", res)
}

func (h *AccountHandler) Update(c *gin.Context) {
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

	var req domain.UpdateAccountRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.AccountUsecase.UpdateAccount(c.Request.Context(), id, &req, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		if strings.Contains(err.Error(), "not found") {
			c.JSON(http.StatusBadRequest, gin.H{"status": "error", "code": http.StatusBadRequest, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully updated account", res)
}

func (h *AccountHandler) Delete(c *gin.Context) {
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

	if err := h.AccountUsecase.DeleteAccount(c.Request.Context(), id, currentUserID); err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully deleted account", nil)
}
