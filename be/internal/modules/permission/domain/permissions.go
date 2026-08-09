package domain

import "personal-life/internal/models"

var ModulePermissions = []models.Permission{
	{Code: "permission:get_all", Name: "Get All Permissions", Path: "/api/v1/permissions", Method: "GET"},
	{Code: "permission:get_by_id", Name: "Get Permission By ID", Path: "/api/v1/permissions/:id", Method: "GET"},
	{Code: "permission:create", Name: "Create Permission", Path: "/api/v1/permissions", Method: "POST"},
	{Code: "permission:update", Name: "Update Permission", Path: "/api/v1/permissions/:id", Method: "PUT"},
	{Code: "permission:delete", Name: "Delete Permission", Path: "/api/v1/permissions/:id", Method: "DELETE"},
	{Code: "permission:sync", Name: "Sync Permissions", Path: "/api/v1/permissions/sync", Method: "POST"},
}
