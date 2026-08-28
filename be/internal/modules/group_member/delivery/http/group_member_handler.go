package http

import (
	"net/http"
	"personal-life/internal/modules/group_member/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type GroupMemberHandler struct {
	GroupMemberUsecase domain.GroupMemberUsecase
}

func NewGroupMemberHandler(r *gin.RouterGroup, us domain.GroupMemberUsecase) {
	handler := &GroupMemberHandler{
		GroupMemberUsecase: us,
	}

	r.GET("/group-members", handler.GetAll)
	r.GET("/group-members/:id", handler.GetByID)
	r.POST("/group-members", handler.Create)
	r.PUT("/group-members/:id", handler.Update)
	r.DELETE("/group-members/:id", handler.Delete)
}

func (h *GroupMemberHandler) GetAll(c *gin.Context) {
	var filter domain.GroupMemberFilterDTO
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

	members, err := h.GroupMemberUsecase.GetAllGroupMembers(c.Request.Context(), &filter)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched group members", members)
}

func (h *GroupMemberHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	member, err := h.GroupMemberUsecase.GetGroupMemberByID(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched group member", member)
}

func (h *GroupMemberHandler) Create(c *gin.Context) {
	var req domain.CreateGroupMemberRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.GroupMemberUsecase.CreateGroupMember(c.Request.Context(), &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusCreated, "Group member created successfully", res)
}

func (h *GroupMemberHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	userIDVal, exists := c.Get("user_id")
	if !exists {
		c.Error(errors.ErrUnauthorized(nil))
		return
	}
	var currentUserID uuid.UUID
	if uid, ok := userIDVal.(uuid.UUID); ok {
		currentUserID = uid
	} else if uidStr, okStr := userIDVal.(string); okStr {
		currentUserID, err = uuid.Parse(uidStr)
		if err != nil {
			c.Error(errors.ErrUnauthorized(err))
			return
		}
	}

	var req domain.UpdateGroupMemberRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.GroupMemberUsecase.UpdateGroupMember(c.Request.Context(), id, &req, currentUserID)
	if err != nil {
		if err.Error() == "only group owner can update group members" {
			c.JSON(http.StatusForbidden, gin.H{
				"status":  "error",
				"code":    http.StatusForbidden,
				"message": err.Error(),
			})
			return
		}
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Group member updated successfully", res)
}

func (h *GroupMemberHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.GroupMemberUsecase.DeleteGroupMember(c.Request.Context(), id); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}

	response.Success(c, http.StatusOK, "Group member deleted successfully", nil)
}
