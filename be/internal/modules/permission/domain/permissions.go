package domain

import "personal-life/internal/models"

var ModulePermissions = []models.Permission{
	{Name: "Get All Permissions", Path: "/api/v1/permissions", Method: "GET"},
	{Name: "Get Permission By ID", Path: "/api/v1/permissions/:id", Method: "GET"},
	{Name: "Create Permission", Path: "/api/v1/permissions", Method: "POST"},
	{Name: "Update Permission", Path: "/api/v1/permissions/:id", Method: "PUT"},
	{Name: "Delete Permission", Path: "/api/v1/permissions/:id", Method: "DELETE"},
	{Name: "Sync Permissions", Path: "/api/v1/permissions/sync", Method: "POST"},
}
