package http

import (
	"net/http"

	"personal-life/internal/modules/upload/domain"
	"personal-life/internal/shared/minio"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
)

type UploadHandler struct {
	minioService *minio.MinioService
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
