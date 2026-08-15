package middleware

import (
	"fmt"
	"log/slog"
	"net/http"
	"strings"

	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
	"github.com/go-playground/validator/v10"
)

// ErrorHandler is a global middleware to intercept and format errors
func ErrorHandler() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Execute the pending handlers in the chain
		c.Next()

		// If there are errors attached to the context
		if len(c.Errors) > 0 {
			// Get the last error
			err := c.Errors.Last().Err

			// Log the error with slog
			slog.Error("Error processing request",
				slog.String("method", c.Request.Method),
				slog.String("path", c.Request.URL.Path),
				slog.Any("error", err),
			)

			if appErr, ok := err.(*errors.AppError); ok {
				// Check if the underlying error is a validation error
				if validationErrs, ok := appErr.Err.(validator.ValidationErrors); ok {
					var errMsgs []string
					for _, f := range validationErrs {
						errMsgs = append(errMsgs, getValidationMessage(f))
					}
					formattedMsg := "Dữ liệu không hợp lệ: " + strings.Join(errMsgs, ", ")
					response.Error(c, appErr.Code, formattedMsg)
					return
				}

				response.Error(c, appErr.Code, appErr.Error())
				return
			}

			// For any unhandled error, default to 500 Internal Server Error
			response.Error(c, http.StatusInternalServerError, "Internal Server Error")
		}
	}
}

// getValidationMessage maps validation tags to custom messages
func getValidationMessage(f validator.FieldError) string {
	switch f.Tag() {
	case "required":
		return fmt.Sprintf("%s là thông tin bắt buộc", f.Field())
	case "email":
		return fmt.Sprintf("%s phải là một địa chỉ email hợp lệ", f.Field())
	case "min":
		return fmt.Sprintf("%s phải có ít nhất %s ký tự", f.Field(), f.Param())
	case "max":
		return fmt.Sprintf("%s không được vượt quá %s ký tự", f.Field(), f.Param())
	default:
		return fmt.Sprintf("%s không hợp lệ", f.Field())
	}
}
