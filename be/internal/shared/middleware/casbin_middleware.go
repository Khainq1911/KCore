package middleware

import (
	"net/http"

	"github.com/casbin/casbin/v3"
	"github.com/gin-gonic/gin"
)

// CasbinMiddleware is the authorization middleware for Gin.
func CasbinMiddleware(enforcer *casbin.Enforcer) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Extract role from the context, which was set by JWTMiddleware
		role, exists := c.Get("role")
		if !exists || role == "" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: missing role"})
			return
		}

		// The subject (user role)
		sub := role.(string)
		
		// The object (requested path)
		obj := c.Request.URL.Path
		
		// The action (HTTP method)
		act := c.Request.Method

		// Check permission
		allowed, err := enforcer.Enforce(sub, obj, act)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Error occurred during authorization"})
			return
		}

		if !allowed {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: insufficient permissions"})
			return
		}

		// Proceed to the next handler
		c.Next()
	}
}
