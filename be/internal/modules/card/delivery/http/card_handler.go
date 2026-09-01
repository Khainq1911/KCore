package http

import (
	"net/http"
	"strings"
	"personal-life/internal/modules/card/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type CardHandler struct {
	CardUsecase domain.CardUsecase
}

func NewCardHandler(r *gin.RouterGroup, us domain.CardUsecase) {
	handler := &CardHandler{
		CardUsecase: us,
	}

	r.GET("/cards", handler.GetAll)
	r.GET("/cards/:id", handler.GetByID)
	r.POST("/cards", handler.Create)
	r.PUT("/cards/:id", handler.Update)
	r.DELETE("/cards/:id", handler.Delete)
}

func (h *CardHandler) getUserID(c *gin.Context) (uuid.UUID, error) {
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

func (h *CardHandler) GetAll(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var filter domain.CardFilterDTO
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

	cards, err := h.CardUsecase.GetAllCards(c.Request.Context(), &filter, currentUserID)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched cards", cards)
}

func (h *CardHandler) GetByID(c *gin.Context) {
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

	card, err := h.CardUsecase.GetCardByID(c.Request.Context(), id, currentUserID)
	if err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched card", card)
}

func (h *CardHandler) Create(c *gin.Context) {
	currentUserID, err := h.getUserID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	var req domain.CreateCardRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.CardUsecase.CreateCard(c.Request.Context(), &req, currentUserID)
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
	response.Success(c, http.StatusCreated, "Successfully created card", res)
}

func (h *CardHandler) Update(c *gin.Context) {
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

	var req domain.UpdateCardRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.CardUsecase.UpdateCard(c.Request.Context(), id, &req, currentUserID)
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
	response.Success(c, http.StatusOK, "Successfully updated card", res)
}

func (h *CardHandler) Delete(c *gin.Context) {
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

	if err := h.CardUsecase.DeleteCard(c.Request.Context(), id, currentUserID); err != nil {
		if strings.Contains(err.Error(), "access denied") {
			c.JSON(http.StatusForbidden, gin.H{"status": "error", "code": http.StatusForbidden, "message": err.Error()})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully deleted card", nil)
}
