package domain

import "personal-life/internal/models"

var ModulePermissions = []models.Permission{
	{Code: "role:get_all", Name: "Get All Roles", Path: "/api/v1/roles", Method: "GET"},
	{Code: "role:get_by_id", Name: "Get Role By ID", Path: "/api/v1/roles/:id", Method: "GET"},
	{Code: "role:create", Name: "Create Role", Path: "/api/v1/roles", Method: "POST"},
	{Code: "role:update", Name: "Update Role", Path: "/api/v1/roles/:id", Method: "PUT"},
	{Code: "role:delete", Name: "Delete Role", Path: "/api/v1/roles/:id", Method: "DELETE"},
}
