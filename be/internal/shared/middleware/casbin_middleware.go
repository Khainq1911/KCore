package middleware

import (
	"net/http"

	"github.com/casbin/casbin/v3"
	"github.com/gin-gonic/gin"
)

// CasbinMiddleware is the authorization middleware for Gin.
func CasbinMiddleware(enforcer *casbin.Enforcer) gin.HandlerFunc {
	return func(c *gin.Context) {
		rolesValue, exists := c.Get("roles")
		if !exists {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: missing role"})
			return
		}

		roles, ok := rolesValue.([]string)
		if !ok || len(roles) == 0 {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: missing role"})
			return
		}

		// The object (requested path)
		obj := c.Request.URL.Path

		// The action (HTTP method)
		act := c.Request.Method

		// A user may have multiple roles. Access is granted when any active role
		// has a matching policy.
		allowed := false
		for _, role := range roles {
			roleAllowed, err := enforcer.Enforce(role, obj, act)
			if err != nil {
				c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Error occurred during authorization"})
				return
			}
			if roleAllowed {
				allowed = true
				break
			}
		}

		if !allowed {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: insufficient permissions"})
			return
		}

		// Proceed to the next handler
		c.Next()
	}
}
