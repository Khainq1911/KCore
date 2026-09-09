package http

import (
	"io"
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"personal-life/internal/modules/receipt/domain"
	"personal-life/internal/shared/response"
)

const maxReceiptSize = 10 << 20

type Handler struct {
	extractor domain.Extractor
}

func NewReceiptHandler(r *gin.RouterGroup, extractor domain.Extractor) {
	h := &Handler{extractor: extractor}
	r.POST("/receipts/extract", h.extract)
}

func (h *Handler) extract(c *gin.Context) {
	if h.extractor == nil {
		response.Error(c, http.StatusServiceUnavailable, "Receipt extraction is not configured")
		return
	}

	file, header, err := c.Request.FormFile("receipt")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "receipt image is required in the 'receipt' form field")
		return
	}
	defer file.Close()

	if header.Size > maxReceiptSize {
		response.Error(c, http.StatusRequestEntityTooLarge, "receipt image must be 10 MB or smaller")
		return
	}
	image, err := io.ReadAll(io.LimitReader(file, maxReceiptSize+1))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "could not read receipt image")
		return
	}
	if len(image) > maxReceiptSize {
		response.Error(c, http.StatusRequestEntityTooLarge, "receipt image must be 10 MB or smaller")
		return
	}

	mimeType := strings.ToLower(strings.TrimSpace(header.Header.Get("Content-Type")))
	// Some clients send image files as application/octet-stream or omit the
	// content type. Detect the actual file type from its magic bytes instead.
	detectedMimeType := http.DetectContentType(image)
	if mimeType == "" || mimeType == "application/octet-stream" || !isSupportedImage(mimeType) {
		mimeType = detectedMimeType
	}
	if !isSupportedImage(mimeType) {
		response.Error(c, http.StatusBadRequest, "receipt must be a JPEG, PNG, or WebP image")
		return
	}

	receipt, err := h.extractor.Extract(c.Request.Context(), image, mimeType)
	if err != nil {
		response.Error(c, http.StatusBadGateway, err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Receipt extracted successfully", receipt)
}

func isSupportedImage(mimeType string) bool {
	switch mimeType {
	case "image/jpeg", "image/png", "image/webp":
		return true
	default:
		return false
	}
}
