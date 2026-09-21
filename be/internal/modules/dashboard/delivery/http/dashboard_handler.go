package http

import (
	"net/http"
	"personal-life/internal/modules/dashboard/domain"
	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type DashboardHandler struct{ uc domain.Usecase }

func NewDashboardHandler(r *gin.RouterGroup, uc domain.Usecase) {
	r.GET("/dashboard", (&DashboardHandler{uc: uc}).Get)
}

func userID(c *gin.Context) (uuid.UUID, error) {
	v, ok := c.Get("user_id")
	if !ok {
		return uuid.Nil, errors.ErrUnauthorized(nil)
	}
	if id, ok := v.(uuid.UUID); ok {
		return id, nil
	}
	if id, ok := v.(string); ok {
		return uuid.Parse(id)
	}
	return uuid.Nil, errors.ErrUnauthorized(nil)
}

func (h *DashboardHandler) Get(c *gin.Context) {
	id, err := userID(c)
	if err != nil {
		c.Error(errors.ErrUnauthorized(err))
		return
	}

	from, to := time.Now().Truncate(24*time.Hour), time.Now().Truncate(24*time.Hour)
	from = time.Date(from.Year(), from.Month(), 1, 0, 0, 0, 0, from.Location())
	to = from.AddDate(0, 1, -1)
	if raw := c.Query("date_from"); raw != "" {
		from, err = time.Parse("2006-01-02", raw)
		if err != nil {
			c.Error(errors.ErrBadRequest(err))
			return
		}
	}
	if raw := c.Query("date_to"); raw != "" {
		to, err = time.Parse("2006-01-02", raw)
		if err != nil {
			c.Error(errors.ErrBadRequest(err))
			return
		}
	}
	if from.After(to) {
		c.Error(errors.ErrBadRequest(nil))
		return
	}

	filter := &domain.DashboardFilter{DateFrom: from, DateTo: to, RecentLimit: queryLimit(c.Query("recent_limit"), 5), UpcomingLimit: queryLimit(c.Query("upcoming_limit"), 5)}
	data, err := h.uc.GetDashboard(c.Request.Context(), filter, id)
	if err != nil {
		c.Error(errors.ErrInternalServerError(err))
		return
	}
	response.Success(c, http.StatusOK, "Successfully fetched dashboard data", data)
}

func queryLimit(raw string, fallback int) int {
	if raw == "" {
		return fallback
	}
	value, err := strconv.Atoi(raw)
	if err != nil || value < 1 {
		return fallback
	}
	if value > 50 {
		return 50
	}
	return value
}
