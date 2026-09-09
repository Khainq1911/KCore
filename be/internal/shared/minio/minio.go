package minio

import (
	"context"
	"fmt"
	"io"
	"log"
	"mime/multipart"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

type FileUploadResult struct {
	BucketName  string `json:"bucket_name"`
	ObjectName  string `json:"object_name"`
	URL         string `json:"url"`
	FileName    string `json:"file_name"`
	Size        int64  `json:"size"`
	ContentType string `json:"content_type"`
}

type MinioService struct {
	Client         *minio.Client
	BucketName     string
	Endpoint       string
	PublicEndpoint string
	UseSSL         bool
}

// NewMinioService initializes MinIO client, verifies connection, and ensures default bucket exists.
func NewMinioService() (*MinioService, error) {
	endpoint := os.Getenv("MINIO_ENDPOINT")
	if endpoint == "" {
		endpoint = "localhost:9000"
	}

	accessKey := os.Getenv("MINIO_ACCESS_KEY")
	if accessKey == "" {
		accessKey = "minioadmin"
	}

	secretKey := os.Getenv("MINIO_SECRET_KEY")
	if secretKey == "" {
		secretKey = "minioadmin"
	}

	bucketName := os.Getenv("MINIO_BUCKET")
	if bucketName == "" {
		bucketName = "personal-life"
	}

	useSSL := os.Getenv("MINIO_USE_SSL") == "true"

	publicEndpoint := os.Getenv("MINIO_PUBLIC_ENDPOINT")
	if publicEndpoint == "" {
		scheme := "http"
		if useSSL {
			scheme = "https"
		}
		publicEndpoint = fmt.Sprintf("%s://%s", scheme, endpoint)
	}
	publicEndpoint = strings.TrimRight(publicEndpoint, "/")

	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		log.Printf("❌ Failed to initialize MinIO client: %v", err)
		return nil, err
	}

	svc := &MinioService{
		Client:         client,
		BucketName:     bucketName,
		Endpoint:       endpoint,
		PublicEndpoint: publicEndpoint,
		UseSSL:         useSSL,
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := svc.EnsureBucket(ctx, bucketName); err != nil {
		log.Printf("⚠️ Warning: Could not ensure bucket %s exists: %v", bucketName, err)
	} else {
		log.Printf("✅ MinIO connected and bucket '%s' ready", bucketName)
	}

	return svc, nil
}

// EnsureBucket creates bucket if it doesn't exist and applies public read policy
func (s *MinioService) EnsureBucket(ctx context.Context, bucketName string) error {
	exists, err := s.Client.BucketExists(ctx, bucketName)
	if err != nil {
		return err
	}

	if !exists {
		err = s.Client.MakeBucket(ctx, bucketName, minio.MakeBucketOptions{})
		if err != nil {
			return fmt.Errorf("failed to create bucket: %w", err)
		}
		log.Printf("✅ Bucket '%s' created successfully", bucketName)
	}

	// Always ensure public read policy is set on the bucket
	if err := s.SetPublicPolicy(ctx, bucketName); err != nil {
		log.Printf("⚠️ Warning: Failed to set public policy for bucket %s: %v", bucketName, err)
	}

	return nil
}

// SetPublicPolicy configures public read access (s3:GetObject) for the specified bucket
func (s *MinioService) SetPublicPolicy(ctx context.Context, bucketName string) error {
	policy := fmt.Sprintf(`{
		"Version": "2012-10-17",
		"Statement": [
			{
				"Effect": "Allow",
				"Principal": {"AWS": ["*"]},
				"Action": ["s3:GetObject"],
				"Resource": ["arn:aws:s3:::%s/*"]
			}
		]
	}`, bucketName)

	return s.Client.SetBucketPolicy(ctx, bucketName, policy)
}

// UploadFile uploads a multipart file to MinIO
func (s *MinioService) UploadFile(ctx context.Context, file *multipart.FileHeader, folder string) (*FileUploadResult, error) {
	src, err := file.Open()
	if err != nil {
		return nil, fmt.Errorf("failed to open uploaded file: %w", err)
	}
	defer src.Close()

	ext := filepath.Ext(file.Filename)
	uniqueID := uuid.New().String()
	cleanFolder := strings.Trim(folder, "/")

	var objectName string
	if cleanFolder != "" {
		objectName = fmt.Sprintf("%s/%s%s", cleanFolder, uniqueID, ext)
	} else {
		objectName = fmt.Sprintf("%s%s", uniqueID, ext)
	}

	contentType := file.Header.Get("Content-Type")
	if contentType == "" {
		contentType = "application/octet-stream"
	}

	return s.UploadReader(ctx, src, objectName, file.Size, contentType, file.Filename)
}

// UploadReader uploads content from an io.Reader to MinIO
func (s *MinioService) UploadReader(ctx context.Context, reader io.Reader, objectName string, objectSize int64, contentType string, originalName string) (*FileUploadResult, error) {
	_, err := s.Client.PutObject(ctx, s.BucketName, objectName, reader, objectSize, minio.PutObjectOptions{
		ContentType: contentType,
	})
	if err != nil {
		return nil, fmt.Errorf("failed to put object to MinIO: %w", err)
	}

	fileURL := s.GetFileURL(objectName)

	return &FileUploadResult{
		BucketName:  s.BucketName,
		ObjectName:  objectName,
		URL:         fileURL,
		FileName:    originalName,
		Size:        objectSize,
		ContentType: contentType,
	}, nil
}

// DeleteFile removes an object from the bucket. Accepts either full URL or objectName.
func (s *MinioService) DeleteFile(ctx context.Context, objectNameOrURL string) error {
	objectName := s.ExtractObjectName(objectNameOrURL)
	if objectName == "" {
		return fmt.Errorf("invalid object name or URL")
	}

	err := s.Client.RemoveObject(ctx, s.BucketName, objectName, minio.RemoveObjectOptions{})
	if err != nil {
		return fmt.Errorf("failed to remove object %s: %w", objectName, err)
	}

	return nil
}

// GetFileURL builds the public URL for an object
func (s *MinioService) GetFileURL(objectName string) string {
	return fmt.Sprintf("%s/%s/%s", s.PublicEndpoint, s.BucketName, strings.TrimPrefix(objectName, "/"))
}

// GetPresignedURL generates a temporary presigned URL for downloading/viewing private objects
func (s *MinioService) GetPresignedURL(ctx context.Context, objectName string, expiry time.Duration) (string, error) {
	cleanName := s.ExtractObjectName(objectName)
	if cleanName == "" {
		return "", fmt.Errorf("invalid object name")
	}
	if expiry <= 0 {
		expiry = 24 * time.Hour
	}
	reqParams := make(url.Values)
	presignedURL, err := s.Client.PresignedGetObject(ctx, s.BucketName, cleanName, expiry, reqParams)
	if err != nil {
		return "", err
	}
	return presignedURL.String(), nil
}

// ExtractObjectName extracts the object path if a full URL is provided
func (s *MinioService) ExtractObjectName(raw string) string {
	raw = strings.TrimSpace(raw)
	if strings.HasPrefix(raw, "http://") || strings.HasPrefix(raw, "https://") {
		u, err := url.Parse(raw)
		if err == nil {
			path := strings.TrimPrefix(u.Path, "/")
			bucketPrefix := s.BucketName + "/"
			if strings.HasPrefix(path, bucketPrefix) {
				return strings.TrimPrefix(path, bucketPrefix)
			}
			return path
		}
	}
	return strings.TrimPrefix(raw, "/")
}
