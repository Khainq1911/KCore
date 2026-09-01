package http

import (
	"net/http"
	"personal-life/internal/modules/institution/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type InstitutionHandler struct {
	InstitutionUsecase domain.InstitutionUsecase
}

func NewInstitutionHandler(r *gin.RouterGroup, us domain.InstitutionUsecase) {
	handler := &InstitutionHandler{
		InstitutionUsecase: us,
	}

	r.GET("/institutions", handler.GetAll)
	r.GET("/institutions/:id", handler.GetByID)
	r.POST("/institutions", handler.Create)
	r.PUT("/institutions/:id", handler.Update)
	r.DELETE("/institutions/:id", handler.Delete)
}

func (h *InstitutionHandler) GetAll(c *gin.Context) {
	var filter domain.InstitutionFilterDTO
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

	institutions, err := h.InstitutionUsecase.GetAllInstitutions(c.Request.Context(), &filter)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched institutions", institutions)
}

func (h *InstitutionHandler) GetByID(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	institution, err := h.InstitutionUsecase.GetInstitutionByID(c.Request.Context(), id)
	if err != nil {
		c.Error(errors.ErrNotFound(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched institution", institution)
}

func (h *InstitutionHandler) Create(c *gin.Context) {
	var req domain.CreateInstitutionRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.InstitutionUsecase.CreateInstitution(c.Request.Context(), &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusCreated, "Successfully created institution", res)
}

func (h *InstitutionHandler) Update(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	var req domain.UpdateInstitutionRequestDTO
	if err := c.ShouldBindJSON(&req); err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	res, err := h.InstitutionUsecase.UpdateInstitution(c.Request.Context(), id, &req)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully updated institution", res)
}

func (h *InstitutionHandler) Delete(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.Error(errors.ErrBadRequest(err))
		return
	}

	if err := h.InstitutionUsecase.DeleteInstitution(c.Request.Context(), id); err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully deleted institution", nil)
}
