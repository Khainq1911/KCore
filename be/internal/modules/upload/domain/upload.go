package domain

import (
	"personal-life/internal/models"
	"personal-life/internal/shared/minio"
)

var ModulePermissions = []models.Permission{
	{Code: "upload:file", Name: "Upload File", Path: "/api/v1/uploads", Method: "POST"},
	{Code: "upload:multiple", Name: "Upload Multiple Files", Path: "/api/v1/uploads/multiple", Method: "POST"},
	{Code: "upload:delete", Name: "Delete Uploaded File", Path: "/api/v1/uploads", Method: "DELETE"},
}

type DeleteFileRequestDTO struct {
	ObjectNameOrURL string `json:"object_name" binding:"required"`
}

type UploadResponseDTO struct {
	File minio.FileUploadResult `json:"file"`
}

type MultipleUploadResponseDTO struct {
	Files []minio.FileUploadResult `json:"files"`
}
