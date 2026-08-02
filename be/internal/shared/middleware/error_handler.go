package middleware

import (
	"log/slog"
	"net/http"

	"personal-life/internal/shared/errors"
	"personal-life/internal/shared/response"

	"github.com/gin-gonic/gin"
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

			// Determine if it's our custom AppError
			if appErr, ok := err.(*errors.AppError); ok {
				response.Error(c, appErr.Code, appErr.Message)
				return
			}

			// For any unhandled error, default to 500 Internal Server Error
			response.Error(c, http.StatusInternalServerError, "Internal Server Error")
		}
	}
}
