package domain

import "personal-life/internal/models"

var ModulePermissions = []models.Permission{
	{Name: "Get All Users", Path: "/api/v1/users", Method: "GET"},
	{Name: "Get User By ID", Path: "/api/v1/users/:id", Method: "GET"},
	{Name: "Create User", Path: "/api/v1/users", Method: "POST"},
	{Name: "Update User", Path: "/api/v1/users/:id", Method: "PUT"},
	{Name: "Delete User", Path: "/api/v1/users/:id", Method: "DELETE"},
}
