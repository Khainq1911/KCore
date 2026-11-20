package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/comment/domain"
)

func Response(c *models.Comment) *domain.Response {
	if c == nil {
		return nil
	}
	r := &domain.Response{CreatedByName: c.User.Name, ID: c.ID, Comment: c.Comment, Star: c.Star, CreatedBy: c.CreatedBy, CreatedAt: c.CreatedAt, UpdatedAt: c.UpdatedAt, Images: []domain.ImageResponse{}}
	for _, d := range c.Documents {
		r.Images = append(r.Images, domain.ImageResponse{ID: d.ID, Name: d.Name, Link: d.Link, ObjectName: d.ObjectName, FileSize: d.FileSize})
	}
	return r
}
func List(cs []models.Comment) []domain.Response {
	out := make([]domain.Response, 0, len(cs))
	for i := range cs {
		out = append(out, *Response(&cs[i]))
	}
	return out
}
