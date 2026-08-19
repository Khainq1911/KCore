package http

import (
	"net/http"
	"personal-life/internal/modules/group_invitation/domain"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type GroupInvitationHandler struct {
	GroupInvitationUsecase domain.GroupInvitationUsecase
}

func NewGroupInvitationHandler(r *gin.RouterGroup, us domain.GroupInvitationUsecase) {
	handler := &GroupInvitationHandler{
		GroupInvitationUsecase: us,
	}

	r.GET("/group-invitations", handler.GetAll)
	r.GET("/group-invitations/me", handler.GetMyInvitations)
	r.GET("/group-invitations/:id", handler.GetByID)
	r.POST("/group-invitations", handler.Create)
	r.PUT("/group-invitations/:id", handler.Update)
	r.DELETE("/group-invitations/:id", handler.Delete)
}

func (h *GroupInvitationHandler) GetAll(c *gin.Context) {
	var filter domain.GroupInvitationFilterDTO
	if err := c.ShouldBindQuery(&filter); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if filter.Page <= 0 {
		filter.Page = 1
	}
	if filter.Limit <= 0 {
		filter.Limit = 10
	}

	invitations, err := h.GroupInvitationUsecase.GetAllGroupInvitations(c.Request.Context(), &filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, invitations)
}

func (h *GroupInvitationHandler) GetMyInvitations(c *gin.Context) {
	var filter domain.GroupInvitationFilterDTO
	if err := c.ShouldBindQuery(&filter); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if filter.Page <= 0 {
		filter.Page = 1
	}
	if filter.Limit <= 0 {
		filter.Limit = 10
	}

	userIDVal, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	
	var userIDStr string
	if _, ok := userIDVal.(uuid.UUID); ok {
		userIDStr = userIDVal.(uuid.UUID).String()
	} else if valStr, okStr := userIDVal.(string); okStr {
		userIDStr = valStr
	} else {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user identity"})
		return
	}

	filter.InvitedUserID = userIDStr

	invitations, err := h.GroupInvitationUsecase.GetAllGroupInvitations(c.Request.Context(), &filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, invitations)
}

func (h *GroupInvitationHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	invitation, err := h.GroupInvitationUsecase.GetGroupInvitationByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Group Invitation not found"})
		return
	}
	c.JSON(http.StatusOK, invitation)
}

func (h *GroupInvitationHandler) Create(c *gin.Context) {
	var req domain.CreateGroupInvitationRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userIDVal, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	userID, ok := userIDVal.(uuid.UUID)
	if !ok {
		userIDStr, okStr := userIDVal.(string)
		if okStr {
			userID, _ = uuid.Parse(userIDStr)
		}
	}

	res, err := h.GroupInvitationUsecase.CreateGroupInvitation(c.Request.Context(), &req, userID)
	if err != nil {
		if err.Error() == "user is already a member of this group" {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, res)
}

func (h *GroupInvitationHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	var req domain.UpdateGroupInvitationRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.GroupInvitationUsecase.UpdateGroupInvitation(c.Request.Context(), id, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, res)
}

func (h *GroupInvitationHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	if err := h.GroupInvitationUsecase.DeleteGroupInvitation(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Group Invitation deleted successfully"})
}
