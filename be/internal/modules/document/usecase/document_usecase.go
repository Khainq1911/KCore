package usecase

import (
	"context"
	"github.com/google/uuid"
	"personal-life/internal/models"
	"personal-life/internal/modules/document/domain"
	"personal-life/internal/modules/document/mapper"
)

type usecase struct{ repo domain.Repository }

func NewDocumentUsecase(r domain.Repository) domain.Usecase { return &usecase{repo: r} }
func (u *usecase) CreateType(c context.Context, x *domain.CreateDocumentTypeRequest) (*domain.DocumentTypeResponse, error) {
	t := &models.DocumentType{Name: x.Name, Code: x.Code, Status: x.Status, Description: x.Description}
	if t.Status == "" {
		t.Status = models.StatusActive
	}
	e := u.repo.CreateType(c, t)
	return mapper.TypeResponse(t), e
}
func (u *usecase) GetType(c context.Context, id uuid.UUID) (*domain.DocumentTypeResponse, error) {
	t, e := u.repo.GetType(c, id)
	return mapper.TypeResponse(t), e
}
func (u *usecase) ListTypes(c context.Context, f *domain.DocumentTypeFilter) (*domain.PageResponse[domain.DocumentTypeResponse], error) {
	v, n, e := u.repo.ListTypes(c, f)
	if f == nil {
		f = &domain.DocumentTypeFilter{Page: 1, Limit: 10}
	}
	return &domain.PageResponse[domain.DocumentTypeResponse]{Items: mapper.TypeList(v), Total: n, Page: f.Page, Limit: f.Limit}, e
}
func (u *usecase) UpdateType(c context.Context, id uuid.UUID, x *domain.UpdateDocumentTypeRequest) (*domain.DocumentTypeResponse, error) {
	t, e := u.repo.GetType(c, id)
	if e != nil {
		return nil, e
	}
	if x.Name != "" {
		t.Name = x.Name
	}
	if x.Code != "" {
		t.Code = x.Code
	}
	if x.Status != "" {
		t.Status = x.Status
	}
	t.Description = x.Description
	e = u.repo.UpdateType(c, t)
	return mapper.TypeResponse(t), e
}
func (u *usecase) DeleteType(c context.Context, id uuid.UUID) error { return u.repo.DeleteType(c, id) }
func (u *usecase) Create(c context.Context, x *domain.CreateDocumentRequest, owner uuid.UUID) (*domain.DocumentResponse, error) {
	d := &models.Document{OwnerID: owner, DocumentTypeID: x.DocumentTypeID, Name: x.Name, Code: x.Code, Status: x.Status, Description: x.Description, BucketName: x.BucketName, ObjectName: x.ObjectName, Link: x.Link, FileSize: x.FileSize}
	if d.Status == "" {
		d.Status = models.StatusActive
	}
	e := u.repo.Create(c, d)
	return mapper.DocumentResponse(d), e
}
func (u *usecase) Get(c context.Context, id, owner uuid.UUID) (*domain.DocumentResponse, error) {
	d, e := u.repo.Get(c, id, owner)
	return mapper.DocumentResponse(d), e
}
func (u *usecase) List(c context.Context, f *domain.DocumentFilter, owner uuid.UUID) (*domain.PageResponse[domain.DocumentResponse], error) {
	v, n, e := u.repo.List(c, f, owner)
	if f == nil {
		f = &domain.DocumentFilter{Page: 1, Limit: 10}
	}
	return &domain.PageResponse[domain.DocumentResponse]{Items: mapper.DocumentList(v), Total: n, Page: f.Page, Limit: f.Limit}, e
}
func (u *usecase) Update(c context.Context, id uuid.UUID, x *domain.UpdateDocumentRequest, owner uuid.UUID) (*domain.DocumentResponse, error) {
	d, e := u.repo.Get(c, id, owner)
	if e != nil {
		return nil, e
	}
	if x.DocumentTypeID != nil {
		d.DocumentTypeID = *x.DocumentTypeID
	}
	if x.Name != "" {
		d.Name = x.Name
	}
	if x.Code != "" {
		d.Code = x.Code
	}
	if x.Status != "" {
		d.Status = x.Status
	}
	d.Description = x.Description
	if x.BucketName != "" {
		d.BucketName = x.BucketName
	}
	if x.ObjectName != "" {
		d.ObjectName = x.ObjectName
	}
	if x.Link != "" {
		d.Link = x.Link
	}
	if x.FileSize != nil {
		d.FileSize = x.FileSize
	}
	e = u.repo.Update(c, d)
	return mapper.DocumentResponse(d), e
}
func (u *usecase) Delete(c context.Context, id, owner uuid.UUID) error {
	return u.repo.Delete(c, id, owner)
}
