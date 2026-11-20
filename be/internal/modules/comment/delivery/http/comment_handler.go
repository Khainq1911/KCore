package http

import (
	"errors"
	"fmt"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"personal-life/internal/modules/comment/domain"
	"personal-life/internal/shared/response"
)

type Handler struct{ uc domain.Usecase }

func NewCommentHandler(r *gin.RouterGroup, uc domain.Usecase) {
	h := &Handler{uc: uc}
	g := r.Group("/comments")
	g.GET("", h.list)
	g.POST("", h.create)
	g.GET("/:id", h.get)
	g.PUT("/:id", h.update)
	g.DELETE("/:id", h.delete)
}
func owner(c *gin.Context) (uuid.UUID, error) {
	v, ok := c.Get("user_id")
	if !ok {
		return uuid.Nil, fmt.Errorf("user_id missing")
	}
	return uuid.Parse(v.(string))
}
func (h *Handler) list(c *gin.Context) {
	if _, e := owner(c); e != nil {
		response.Error(c, 401, e.Error())
		return
	}
	var f domain.Filter
	_ = c.ShouldBindQuery(&f)
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 10
	}
	v, e := h.uc.List(c, &f)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched comments", v)
}
func (h *Handler) create(c *gin.Context) {
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, e.Error())
		return
	}
	var x domain.CreateRequest
	if e = c.ShouldBindJSON(&x); e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	v, e := h.uc.Create(c, &x, o)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 201, "Successfully created comment", v)
}
func (h *Handler) update(c *gin.Context) {
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, e.Error())
		return
	}
	i, e := uuid.Parse(c.Param("id"))
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	var x domain.UpdateRequest
	if e = c.ShouldBindJSON(&x); e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	v, e := h.uc.Update(c, i, &x, o)
	if e != nil {
		response.Error(c, 404, e.Error())
		return
	}
	response.Success(c, 200, "Successfully updated comment", v)
}
func (h *Handler) delete(c *gin.Context) {
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, e.Error())
		return
	}
	i, e := uuid.Parse(c.Param("id"))
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	if e = h.uc.Delete(c, i, o); e != nil {
		if errors.Is(e, gorm.ErrRecordNotFound) {
			response.Error(c, 404, e.Error())
			return
		}
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully deleted comment", nil)
}
func (h *Handler) get(c *gin.Context) {
	if _, e := owner(c); e != nil {
		response.Error(c, 401, e.Error())
		return
	}
	i, e := uuid.Parse(c.Param("id"))
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	v, e := h.uc.Get(c, i)
	if e != nil {
		response.Error(c, 404, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched comment", v)
}
