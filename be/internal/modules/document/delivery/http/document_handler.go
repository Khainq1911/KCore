package http

import (
	"fmt"
	"personal-life/internal/modules/document/domain"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type Handler struct{ uc domain.Usecase }

func NewDocumentHandler(r *gin.RouterGroup, uc domain.Usecase) {
	h := &Handler{uc: uc}
	t := r.Group("/document-types")
	t.GET("", h.listTypes)
	t.POST("", h.createType)
	t.GET("/:id", h.getType)
	t.PUT("/:id", h.updateType)
	t.DELETE("/:id", h.deleteType)
	d := r.Group("/documents")
	d.GET("", h.list)
	d.POST("", h.create)
	d.GET("/:id", h.get)
	d.PUT("/:id", h.update)
	d.DELETE("/:id", h.delete)
}
func id(c *gin.Context) (uuid.UUID, error) { return uuid.Parse(c.Param("id")) }
func owner(c *gin.Context) (uuid.UUID, error) {
	v, ok := c.Get("user_id")
	if !ok {
		return uuid.Nil, fmt.Errorf("user_id is missing")
	}
	s, ok := v.(string)
	if !ok {
		return uuid.Nil, fmt.Errorf("invalid user_id")
	}
	return uuid.Parse(s)
}
func bind(c *gin.Context, v any) bool {
	if e := c.ShouldBindJSON(v); e != nil {
		response.Error(c, 400, e.Error())
		return false
	}
	return true
}
func (h *Handler) listTypes(c *gin.Context) {
	var f domain.DocumentTypeFilter
	_ = c.ShouldBindQuery(&f)
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 10
	}
	v, e := h.uc.ListTypes(c, &f)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched document types", v)
}
func (h *Handler) createType(c *gin.Context) {
	var x domain.CreateDocumentTypeRequest
	if !bind(c, &x) {
		return
	}
	v, e := h.uc.CreateType(c, &x)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 201, "Successfully created document type", v)
}
func (h *Handler) getType(c *gin.Context) {
	i, e := id(c)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	v, e := h.uc.GetType(c, i)
	if e != nil {
		response.Error(c, 404, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched document type", v)
}
func (h *Handler) updateType(c *gin.Context) {
	i, e := id(c)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	var x domain.UpdateDocumentTypeRequest
	if !bind(c, &x) {
		return
	}
	v, e := h.uc.UpdateType(c, i, &x)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully updated document type", v)
}
func (h *Handler) deleteType(c *gin.Context) {
	i, e := id(c)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	if e = h.uc.DeleteType(c, i); e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully deleted document type", nil)
}
func (h *Handler) list(c *gin.Context) {
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	var f domain.DocumentFilter
	_ = c.ShouldBindQuery(&f)
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 {
		f.Limit = 10
	}
	v, e := h.uc.List(c, &f, o)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched documents", v)
}
func (h *Handler) create(c *gin.Context) {
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	var x domain.CreateDocumentRequest
	if !bind(c, &x) {
		return
	}
	v, e := h.uc.Create(c, &x, o)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 201, "Successfully created document", v)
}
func (h *Handler) get(c *gin.Context) {
	i, e := id(c)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	v, e := h.uc.Get(c, i, o)
	if e != nil {
		response.Error(c, 404, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched document", v)
}
func (h *Handler) update(c *gin.Context) {
	i, e := id(c)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	var x domain.UpdateDocumentRequest
	if !bind(c, &x) {
		return
	}
	v, e := h.uc.Update(c, i, &x, o)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully updated document", v)
}
func (h *Handler) delete(c *gin.Context) {
	i, e := id(c)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	o, e := owner(c)
	if e != nil {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	if e = h.uc.Delete(c, i, o); e != nil {
		if e == gorm.ErrRecordNotFound {
			response.Error(c, 404, e.Error())
		} else {
			response.Error(c, 500, e.Error())
		}
		return
	}
	response.Success(c, 200, "Successfully deleted document", nil)
}
