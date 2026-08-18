package http

import (
	"fmt"
	"net/http"
	"personal-life/internal/modules/group_member/domain"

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
		fmt.Println("ErrorGetAllGroupMembers:", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if filter.Page <= 0 {
		filter.Page = 1
	}
	if filter.Limit <= 0 {
		filter.Limit = 10
	}
	fmt.Println("Filter:", filter)

	members, err := h.GroupMemberUsecase.GetAllGroupMembers(c.Request.Context(), &filter)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, members)
}

func (h *GroupMemberHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	member, err := h.GroupMemberUsecase.GetGroupMemberByID(c.Request.Context(), id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Group Member not found"})
		return
	}
	c.JSON(http.StatusOK, member)
}

func (h *GroupMemberHandler) Create(c *gin.Context) {
	var req domain.CreateGroupMemberRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.GroupMemberUsecase.CreateGroupMember(c.Request.Context(), &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, res)
}

func (h *GroupMemberHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	var req domain.UpdateGroupMemberRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	res, err := h.GroupMemberUsecase.UpdateGroupMember(c.Request.Context(), id, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, res)
}

func (h *GroupMemberHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID format"})
		return
	}

	if err := h.GroupMemberUsecase.DeleteGroupMember(c.Request.Context(), id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Group Member deleted successfully"})
}
