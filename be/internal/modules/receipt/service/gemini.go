package service

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"google.golang.org/genai"
	"personal-life/internal/modules/receipt/domain"
)

const defaultModel = "gemini-2.5-flash"

type GeminiExtractor struct {
	client *genai.Client
	model  string
}

func NewGeminiExtractor(ctx context.Context, apiKey, model string) (*GeminiExtractor, error) {
	if strings.TrimSpace(apiKey) == "" {
		return nil, errors.New("GEMINI_API_KEY is not configured")
	}
	if strings.TrimSpace(model) == "" {
		model = defaultModel
	}

	client, err := genai.NewClient(ctx, &genai.ClientConfig{
		APIKey:  apiKey,
		Backend: genai.BackendGeminiAPI,
	})
	if err != nil {
		return nil, fmt.Errorf("create Gemini client: %w", err)
	}
	return &GeminiExtractor{client: client, model: model}, nil
}

func (e *GeminiExtractor) Extract(ctx context.Context, image []byte, mimeType string) (*domain.Receipt, error) {
	if e == nil || e.client == nil {
		return nil, errors.New("receipt extractor is not configured")
	}
	if len(image) == 0 {
		return nil, errors.New("receipt image is empty")
	}
	if strings.TrimSpace(mimeType) == "" {
		return nil, errors.New("receipt image MIME type is required")
	}

	result, err := e.client.Models.GenerateContent(ctx, e.model, []*genai.Content{{
		Parts: []*genai.Part{
			{Text: "Extract the merchant or store name and the final total amount from this receipt. Use the amount shown next to the grand total, total, amount due, or equivalent. Return 0 when a value cannot be read. Do not include currency symbols in total_price."},
			{InlineData: &genai.Blob{Data: image, MIMEType: mimeType}},
		},
	}}, &genai.GenerateContentConfig{
		ResponseMIMEType: "application/json",
		ResponseSchema: &genai.Schema{
			Type:     genai.TypeObject,
			Required: []string{"name", "total_price"},
			Properties: map[string]*genai.Schema{
				"name":        {Type: genai.TypeString, Description: "Merchant or store name"},
				"total_price": {Type: genai.TypeNumber, Description: "Final receipt total as a number"},
			},
		},
	})
	if err != nil {
		return nil, fmt.Errorf("extract receipt with Gemini: %w", err)
	}

	text := strings.TrimSpace(result.Text())
	if text == "" {
		return nil, errors.New("Gemini returned an empty receipt result")
	}
	var receipt domain.Receipt
	if err := json.Unmarshal([]byte(text), &receipt); err != nil {
		return nil, fmt.Errorf("decode Gemini receipt result: %w", err)
	}
	return &receipt, nil
}
