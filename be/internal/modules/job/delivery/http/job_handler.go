package http

import (
	"fmt"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"net/http"
	"personal-life/internal/modules/job/domain"
	"personal-life/internal/shared/response"
)

type Handler struct{ uc domain.Usecase }

func NewJobHandler(r *gin.RouterGroup, uc domain.Usecase) {
	h := &Handler{uc: uc}
	g := r.Group("/jobs")
	g.GET("", h.list)
	g.POST("", h.create)
	g.GET("/:id", h.get)
	g.PUT("/:id", h.update)
	g.DELETE("/:id", h.delete)
	g.GET("/import/template", h.template)
	g.POST("/import", h.importJobs)
}

func (h *Handler) template(c *gin.Context) {
	c.Header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	c.Header("Content-Disposition", `attachment; filename="job-import-template.xlsx"`)
	if err := h.uc.ExportTemplate(c, c.Writer); err != nil {
		response.Error(c, 500, err.Error())
	}
}

func (h *Handler) importJobs(c *gin.Context) {
	uid, ok := currentUserID(c)
	if !ok {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	file, err := c.FormFile("file")
	if err != nil {
		response.Error(c, 400, "Vui lòng chọn file Excel")
		return
	}
	opened, err := file.Open()
	if err != nil {
		response.Error(c, 400, "Không thể đọc file Excel")
		return
	}
	defer opened.Close()
	count, err := h.uc.Import(c, opened, uid)
	if err != nil {
		response.Error(c, 400, err.Error())
		return
	}
	response.Success(c, 201, fmt.Sprintf("Đã import %d công việc", count), gin.H{"count": count})
}
func currentUserID(c *gin.Context) (uuid.UUID, bool) {
	v, ok := c.Get("user_id")
	if !ok {
		return uuid.Nil, false
	}
	s, ok := v.(string)
	if !ok {
		return uuid.Nil, false
	}
	id, e := uuid.Parse(s)
	return id, e == nil
}
func (h *Handler) list(c *gin.Context) {
	uid, ok := currentUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user identity")
		return
	}
	var f domain.JobFilter
	_ = c.ShouldBindQuery(&f)
	if f.Page < 1 {
		f.Page = 1
	}
	if f.Limit < 1 || f.Limit > 200 {
		f.Limit = 10
	}
	v, e := h.uc.GetAll(c, &f, uid)
	if e != nil {
		response.Error(c, 500, e.Error())
		return
	}
	response.Success(c, 200, "Successfully fetched jobs", v)
}
func (h *Handler) create(c *gin.Context) {
	uid, ok := currentUserID(c)
	if !ok {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	var req domain.CreateJobRequest
	if e := c.ShouldBindJSON(&req); e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	v, e := h.uc.Create(c, &req, uid)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	response.Success(c, 201, "Successfully created job", v)
}
func (h *Handler) get(c *gin.Context) {
	id, e := uuid.Parse(c.Param("id"))
	if e != nil {
		response.Error(c, 400, "Invalid job id")
		return
	}
	uid, ok := currentUserID(c)
	if !ok {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	v, e := h.uc.GetByID(c, id, uid)
	if e != nil {
		response.Error(c, 404, "Job not found")
		return
	}
	response.Success(c, 200, "Successfully fetched job", v)
}
func (h *Handler) update(c *gin.Context) {
	id, e := uuid.Parse(c.Param("id"))
	if e != nil {
		response.Error(c, 400, "Invalid job id")
		return
	}
	uid, ok := currentUserID(c)
	if !ok {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	var req domain.UpdateJobRequest
	if e = c.ShouldBindJSON(&req); e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	v, e := h.uc.Update(c, id, &req, uid)
	if e != nil {
		response.Error(c, 400, e.Error())
		return
	}
	response.Success(c, 200, "Successfully updated job", v)
}
func (h *Handler) delete(c *gin.Context) {
	id, e := uuid.Parse(c.Param("id"))
	if e != nil {
		response.Error(c, 400, "Invalid job id")
		return
	}
	uid, ok := currentUserID(c)
	if !ok {
		response.Error(c, 401, "Invalid user identity")
		return
	}
	if e = h.uc.Delete(c, id, uid); e != nil {
		response.Error(c, 404, "Job not found")
		return
	}
	response.Success(c, 200, "Successfully deleted job", nil)
}
