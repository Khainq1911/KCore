package domain

import "personal-life/internal/models"

var ModulePermissions = []models.Permission{
	{Name: "Get All Roles", Path: "/api/v1/roles", Method: "GET"},
	{Name: "Get Role By ID", Path: "/api/v1/roles/:id", Method: "GET"},
	{Name: "Create Role", Path: "/api/v1/roles", Method: "POST"},
	{Name: "Update Role", Path: "/api/v1/roles/:id", Method: "PUT"},
	{Name: "Delete Role", Path: "/api/v1/roles/:id", Method: "DELETE"},
}
