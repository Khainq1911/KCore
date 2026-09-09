package mapper

import (
	"personal-life/internal/models"
	"personal-life/internal/modules/document/domain"
)

func TypeResponse(t *models.DocumentType) *domain.DocumentTypeResponse {
	if t == nil {
		return nil
	}
	return &domain.DocumentTypeResponse{
		ID:          t.ID,
		Status:      t.Status,
		Description: t.Description,
		Name:        t.Name,
		Code:        t.Code,
		CreatedAt:   t.CreatedAt,
		UpdatedAt:   t.UpdatedAt,
	}
}
func DocumentResponse(d *models.Document) *domain.DocumentResponse {
	if d == nil {
		return nil
	}
	return &domain.DocumentResponse{
		ID:             d.ID,
		OwnerID:        d.OwnerID,
		DocumentTypeID: d.DocumentTypeID,
		DocumentType:   TypeResponse(&d.DocumentType),
		Status:         d.Status,
		Description:    d.Description,
		Name:           d.Name,
		Code:           d.Code,
		BucketName:     d.BucketName,
		ObjectName:     d.ObjectName,
		Link:           d.Link,
		FileSize:       d.FileSize,
		CreatedAt:      d.CreatedAt,
		UpdatedAt:      d.UpdatedAt,
	}
}
func DocumentList(ds []models.Document) []domain.DocumentResponse {
	out := make([]domain.DocumentResponse, 0, len(ds))
	for i := range ds {
		out = append(out, *DocumentResponse(&ds[i]))
	}
	return out
}
func TypeList(ts []models.DocumentType) []domain.DocumentTypeResponse {
	out := make([]domain.DocumentTypeResponse, 0, len(ts))
	for i := range ts {
		out = append(out, *TypeResponse(&ts[i]))
	}
	return out
}
