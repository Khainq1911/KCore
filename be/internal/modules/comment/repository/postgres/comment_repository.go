package postgres

import (
	"context"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"personal-life/internal/models"
	"personal-life/internal/modules/comment/domain"
)

type repository struct{ db *gorm.DB }

func NewCommentRepository(db *gorm.DB) domain.Repository { return &repository{db: db} }
func (r *repository) preload(q *gorm.DB) *gorm.DB {
	return q.Preload("User").Preload("Documents", "document_type_id = ?", models.CommentImageDocumentTypeID)
}
func (r *repository) Create(c context.Context, v *models.Comment) error {
	return r.db.WithContext(c).Create(v).Error
}
func (r *repository) AttachImages(c context.Context, id uuid.UUID, xs []domain.ImageInput) error {
	for _, x := range xs {
		d := &models.Document{ID: x.ID, OwnerID: id, DocumentTypeID: models.CommentImageDocumentTypeID, Name: x.Name, Code: uuid.NewString(), BucketName: x.BucketName, ObjectName: x.ObjectName, Link: x.Link, FileSize: x.FileSize}
		if d.ID == uuid.Nil {
			d.ID = uuid.New()
		}
		if e := r.db.WithContext(c).Create(d).Error; e != nil {
			return e
		}
	}
	return nil
}
func (r *repository) ReplaceImages(c context.Context, id uuid.UUID, xs []domain.ImageInput) error {
	if e := r.db.WithContext(c).Where("owner_id = ? AND document_type_id = ?", id, models.CommentImageDocumentTypeID).Delete(&models.Document{}).Error; e != nil {
		return e
	}
	return r.AttachImages(c, id, xs)
}
func (r *repository) Get(c context.Context, id uuid.UUID) (*models.Comment, error) {
	var v models.Comment
	err := r.preload(r.db.WithContext(c)).First(&v, "id = ?", id).Error
	return &v, err
}
func (r *repository) GetOwned(c context.Context, id, owner uuid.UUID) (*models.Comment, error) {
	var v models.Comment
	e := r.preload(r.db.WithContext(c)).Where("id = ? AND created_by = ?", id, owner).First(&v).Error
	return &v, e
}
func (r *repository) List(c context.Context, f *domain.Filter) ([]models.Comment, int64, float64, error) {
	var v []models.Comment
	var n int64
	var avg float64
	q := r.db.WithContext(c).Model(&models.Comment{})
	if e := q.Count(&n).Error; e != nil {
		return nil, 0, 0, e
	}
	if e := r.db.WithContext(c).Model(&models.Comment{}).Select("COALESCE(AVG(star),0)").Scan(&avg).Error; e != nil {
		return nil, 0, 0, e
	}
	if f != nil && f.Limit > 0 {
		q = q.Offset((f.Page - 1) * f.Limit).Limit(f.Limit)
	}
	e := r.preload(q).Order("created_at DESC, id DESC").Find(&v).Error
	return v, n, avg, e
}
func (r *repository) Update(c context.Context, v *models.Comment) error {
	return r.db.WithContext(c).Model(v).Select("Comment", "Star", "UpdatedAt").Updates(v).Error
}
func (r *repository) Delete(c context.Context, id, owner uuid.UUID) error {
	return r.db.WithContext(c).Transaction(func(tx *gorm.DB) error {
		var owned models.Comment
		if err := tx.Select("id").Where("id = ? AND created_by = ?", id, owner).First(&owned).Error; err != nil {
			return err
		}
		if e := tx.Where("owner_id = ? AND document_type_id = ?", id, models.CommentImageDocumentTypeID).Delete(&models.Document{}).Error; e != nil {
			return e
		}
		return tx.Delete(&models.Comment{}, "id = ? AND created_by = ?", id, owner).Error
	})
}
