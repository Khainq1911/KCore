package domain

import (
	"context"
	"personal-life/internal/models"
)

var ModulePermissions = []models.Permission{
	{Code: "receipt:extract", Name: "Extract Receipt", Path: "/api/v1/receipts/extract", Method: "POST"},
}

// Receipt is the small, normalized result returned by receipt extraction.
type Receipt struct {
	Name       string  `json:"name"`
	TotalPrice float64 `json:"total_price"`
}

type Extractor interface {
	Extract(context.Context, []byte, string) (*Receipt, error)
}
