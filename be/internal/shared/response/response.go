package response

import (
	"github.com/gin-gonic/gin"
)

// Response represents the standard API response format
type Response struct {
	Status  string      `json:"status"` // "success" or "error"
	Code    int         `json:"code"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

// Success sends a standard JSON success response
func Success(c *gin.Context, statusCode int, message string, data interface{}) {
	c.JSON(statusCode, Response{
		Status:  "success",
		Code:    statusCode,
		Message: message,
		Data:    data,
	})
}

// Error sends a standard JSON error response
func Error(c *gin.Context, statusCode int, message string) {
	c.JSON(statusCode, Response{
		Status:  "error",
		Code:    statusCode,
		Message: message,
	})
}
