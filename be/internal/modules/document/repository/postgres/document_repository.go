package postgres

import (
	"context"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"personal-life/internal/models"
	"personal-life/internal/modules/document/domain"
)

type repository struct{ db *gorm.DB }

func NewDocumentRepository(db *gorm.DB) domain.Repository { return &repository{db: db} }
func (r *repository) CreateType(c context.Context, t *models.DocumentType) error {
	return r.db.WithContext(c).Create(t).Error
}
func (r *repository) GetType(c context.Context, id uuid.UUID) (*models.DocumentType, error) {
	var t models.DocumentType
	e := r.db.WithContext(c).First(&t, "id = ?", id).Error
	return &t, e
}
func (r *repository) ListTypes(c context.Context, f *domain.DocumentTypeFilter) ([]models.DocumentType, int64, error) {
	var v []models.DocumentType
	var n int64
	q := r.db.WithContext(c).Model(&models.DocumentType{})
	if f != nil {
		if f.Status != "" {
			q = q.Where("status = ?", f.Status)
		}
		if f.Search != "" {
			p := "%" + f.Search + "%"
			q = q.Where("name ILIKE ? OR code ILIKE ?", p, p)
		}
	}
	if e := q.Count(&n).Error; e != nil {
		return nil, 0, e
	}
	if f != nil && f.Limit > 0 {
		q = q.Offset((f.Page - 1) * f.Limit).Limit(f.Limit)
	}
	e := q.Order("name ASC").Find(&v).Error
	return v, n, e
}
func (r *repository) UpdateType(c context.Context, t *models.DocumentType) error {
	return r.db.WithContext(c).Model(t).Select("Name", "Code", "Status", "Description", "UpdatedAt").Updates(t).Error
}
func (r *repository) DeleteType(c context.Context, id uuid.UUID) error {
	return r.db.WithContext(c).Delete(&models.DocumentType{}, "id = ?", id).Error
}
func (r *repository) Create(c context.Context, d *models.Document) error {
	return r.db.WithContext(c).Create(d).Error
}
func (r *repository) Get(c context.Context, id, owner uuid.UUID) (*models.Document, error) {
	var d models.Document
	e := r.db.WithContext(c).Preload("DocumentType").Where("id = ? AND owner_id = ?", id, owner).First(&d).Error
	return &d, e
}
func (r *repository) List(c context.Context, f *domain.DocumentFilter, owner uuid.UUID) ([]models.Document, int64, error) {
	var v []models.Document
	var n int64
	q := r.db.WithContext(c).Model(&models.Document{}).Where("owner_id = ?", owner)
	if f != nil {
		if f.Status != "" {
			q = q.Where("status = ?", f.Status)
		}
		if f.DocumentTypeID != "" {
			q = q.Where("document_type_id = ?", f.DocumentTypeID)
		}
		if f.Search != "" {
			p := "%" + f.Search + "%"
			q = q.Where("name ILIKE ? OR code ILIKE ?", p, p)
		}
	}
	if e := q.Count(&n).Error; e != nil {
		return nil, 0, e
	}
	if f != nil && f.Limit > 0 {
		q = q.Offset((f.Page - 1) * f.Limit).Limit(f.Limit)
	}
	e := q.Preload("DocumentType").Order("created_at DESC").Find(&v).Error
	return v, n, e
}
func (r *repository) Update(c context.Context, d *models.Document) error {
	return r.db.WithContext(c).Model(d).Select("DocumentTypeID", "Name", "Code", "Status", "Description", "BucketName", "ObjectName", "Link", "FileSize", "UpdatedAt").Updates(d).Error
}
func (r *repository) Delete(c context.Context, id, owner uuid.UUID) error {
	return r.db.WithContext(c).Delete(&models.Document{}, "id = ? AND owner_id = ?", id, owner).Error
}
