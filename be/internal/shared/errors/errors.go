package errors

import (
	"fmt"
	"net/http"
)

// AppError is a custom error type that includes an HTTP status code
type AppError struct {
	Code    int
	Message string
	Err     error
}

// Error implements the error interface
func (e *AppError) Error() string {
	if e.Err != nil {
		return fmt.Sprintf("%s: %v", e.Message, e.Err)
	}
	return e.Message
}

// New creates a new AppError
func New(code int, message string, err error) *AppError {
	return &AppError{
		Code:    code,
		Message: message,
		Err:     err,
	}
}

// Common errors
var (
	ErrBadRequest          = func(err error) *AppError { return New(http.StatusBadRequest, "Bad Request", err) }
	ErrUnauthorized        = func(err error) *AppError { return New(http.StatusUnauthorized, "Unauthorized", err) }
	ErrNotFound            = func(err error) *AppError { return New(http.StatusNotFound, "Not Found", err) }
	ErrInternalServerError = func(err error) *AppError { return New(http.StatusInternalServerError, "Internal Server Error", err) }
	ErrConflict            = func(err error) *AppError { return New(http.StatusConflict, "Conflict", err) }
)
