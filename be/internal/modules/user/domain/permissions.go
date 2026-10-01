package domain

import "personal-life/internal/models"

var ModulePermissions = []models.Permission{
	{Code: "user:get_all", Name: "Get All Users", Path: "/api/v1/users", Method: "GET"},
	{Code: "user:get_by_id", Name: "Get User By ID", Path: "/api/v1/users/:id", Method: "GET"},
	{Code: "user:get_me", Name: "Get My Info", Path: "/api/v1/users/me", Method: "GET"},
	{Code: "user:change_password", Name: "Change Own Password", Path: "/api/v1/users/me/password", Method: "POST"},
	{Code: "user:create", Name: "Create User", Path: "/api/v1/users", Method: "POST"},
	{Code: "user:update", Name: "Update User", Path: "/api/v1/users/:id", Method: "PUT"},
	{Code: "user:delete", Name: "Delete User", Path: "/api/v1/users/:id", Method: "DELETE"},
	{Code: "user:get_roles", Name: "Get User Roles", Path: "/api/v1/users/:id/roles", Method: "GET"},
	{Code: "user:assign_roles", Name: "Assign User Roles", Path: "/api/v1/users/:id/roles", Method: "PUT"},
}
