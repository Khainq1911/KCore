package http

import (
	"fmt"
	"mime/multipart"
	"net/http"
	"strconv"
	"strings"
	"time"

	"personal-life/internal/modules/upload/domain"
	"personal-life/internal/shared/minio"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
)

type UploadHandler struct {
	minioService *minio.MinioService
}

const maxImageSize int64 = 10 * 1024 * 1024

func validateImage(file *multipart.FileHeader) error {
	if file.Size <= 0 || file.Size > maxImageSize {
		return fmt.Errorf("image must be between 1 byte and 10 MB")
	}
	contentType := file.Header.Get("Content-Type")
	if !strings.HasPrefix(contentType, "image/") {
		return fmt.Errorf("only image files are allowed")
	}
	return nil
}

func NewUploadHandler(rg *gin.RouterGroup, minioService *minio.MinioService) *UploadHandler {
	handler := &UploadHandler{
		minioService: minioService,
	}

	uploads := rg.Group("/uploads")
	{
		uploads.POST("", handler.UploadSingleFile)
		uploads.POST("/multiple", handler.UploadMultipleFiles)
		uploads.DELETE("", handler.DeleteFile)
		uploads.GET("/presign", handler.GetPresignedURL)
	}

	return handler
}

// UploadSingleFile godoc
// @Summary Upload single file
// @Description Upload a single file to MinIO (multipart form-data with key 'file')
func (h *UploadHandler) UploadSingleFile(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "No file provided or invalid form field 'file'")
		return
	}
	if err := validateImage(file); err != nil {
		response.Error(c, http.StatusBadRequest, err.Error())
		return
	}

	folder := c.DefaultPostForm("folder", "uploads")

	result, err := h.minioService.UploadFile(c.Request.Context(), file, folder)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to upload file: "+err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "File uploaded successfully", result)
}

// UploadMultipleFiles godoc
// @Summary Upload multiple files
// @Description Upload multiple files to MinIO (multipart form-data with key 'files')
func (h *UploadHandler) UploadMultipleFiles(c *gin.Context) {
	form, err := c.MultipartForm()
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid multipart form: "+err.Error())
		return
	}

	files := form.File["files"]
	if len(files) == 0 {
		response.Error(c, http.StatusBadRequest, "No files found with key 'files'")
		return
	}

	folder := c.DefaultPostForm("folder", "uploads")

	var uploadedResults []minio.FileUploadResult
	for _, file := range files {
		if err := validateImage(file); err != nil {
			response.Error(c, http.StatusBadRequest, err.Error())
			return
		}
		res, err := h.minioService.UploadFile(c.Request.Context(), file, folder)
		if err != nil {
			response.Error(c, http.StatusInternalServerError, "Failed to upload file "+file.Filename+": "+err.Error())
			return
		}
		uploadedResults = append(uploadedResults, *res)
	}

	response.Success(c, http.StatusCreated, "Files uploaded successfully", uploadedResults)
}

// DeleteFile godoc
// @Summary Delete file
// @Description Delete an existing file from MinIO by object name or full URL
func (h *UploadHandler) DeleteFile(c *gin.Context) {
	var req domain.DeleteFileRequestDTO

	// Check JSON body first, fallback to query parameter `object_name`
	if err := c.ShouldBindJSON(&req); err != nil {
		req.ObjectNameOrURL = c.Query("object_name")
	}

	if req.ObjectNameOrURL == "" {
		response.Error(c, http.StatusBadRequest, "Field 'object_name' is required in JSON body or query param")
		return
	}

	if err := h.minioService.DeleteFile(c.Request.Context(), req.ObjectNameOrURL); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to delete file: "+err.Error())
		return
	}

	response.Success(c, http.StatusOK, "File deleted successfully", nil)
}

// GetPresignedURL godoc
// @Summary Get presigned URL
// @Description Generate a presigned URL to view or download a file from MinIO
func (h *UploadHandler) GetPresignedURL(c *gin.Context) {
	objectName := c.Query("object_name")
	if objectName == "" {
		response.Error(c, http.StatusBadRequest, "Query param 'object_name' is required")
		return
	}

	expirySec := 86400 // Default 24 hours
	if expStr := c.Query("expiry"); expStr != "" {
		if exp, err := strconv.Atoi(expStr); err == nil && exp > 0 {
			expirySec = exp
		}
	}

	presignedURL, err := h.minioService.GetPresignedURL(c.Request.Context(), objectName, time.Duration(expirySec)*time.Second)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to generate presigned URL: "+err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Presigned URL generated successfully", gin.H{
		"url":         presignedURL,
		"object_name": objectName,
		"expires_in":  expirySec,
	})
}

