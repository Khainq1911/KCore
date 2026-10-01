package usecase

import (
	"context"
	"github.com/google/uuid"
	"personal-life/internal/models"
	"personal-life/internal/modules/comment/domain"
	"personal-life/internal/modules/comment/mapper"
)

type usecase struct{ repo domain.Repository }

func NewCommentUsecase(r domain.Repository) domain.Usecase { return &usecase{repo: r} }
func (u *usecase) Create(c context.Context, x *domain.CreateRequest, owner uuid.UUID) (*domain.Response, error) {
	v := &models.Comment{Comment: x.Comment, Star: x.Star, CreatedBy: owner}
	if e := u.repo.Create(c, v); e != nil {
		return nil, e
	}
	if e := u.repo.AttachImages(c, v.ID, x.Images); e != nil {
		return nil, e
	}
	v, _ = u.repo.Get(c, v.ID, owner)
	return mapper.Response(v), nil
}
func (u *usecase) List(c context.Context, f *domain.Filter, owner uuid.UUID) (*domain.PageResponse, error) {
	if f == nil {
		f = &domain.Filter{Page: 1, Limit: 10}
	}
	if f.Page < 1 {
		f.Page = 1
	}
	v, n, a, e := u.repo.List(c, f, owner)
	return &domain.PageResponse{Items: mapper.List(v), Total: n, Page: f.Page, Limit: f.Limit, AverageStar: a}, e
}
func (u *usecase) Get(c context.Context, id, owner uuid.UUID) (*domain.Response, error) {
	v, e := u.repo.Get(c, id, owner)
	return mapper.Response(v), e
}
func (u *usecase) Update(c context.Context, id uuid.UUID, x *domain.UpdateRequest, owner uuid.UUID) (*domain.Response, error) {
	v, e := u.repo.Get(c, id, owner)
	if e != nil {
		return nil, e
	}
	if x.Comment != "" {
		v.Comment = x.Comment
	}
	if x.Star > 0 {
		v.Star = x.Star
	}
	e = u.repo.Update(c, v)
	if e == nil && x.Images != nil {
		e = u.repo.ReplaceImages(c, id, x.Images)
	}
	if e == nil {
		v, _ = u.repo.Get(c, id, owner)
	}
	return mapper.Response(v), e
}
func (u *usecase) Delete(c context.Context, id, owner uuid.UUID) error {
	return u.repo.Delete(c, id, owner)
}
