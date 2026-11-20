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
		// Comment detail reads use the collection view permission.
		if act == http.MethodGet && c.FullPath() == "/api/v1/comments/:id" {
			obj = "/api/v1/comments"
		}

		// A user may have multiple roles. Access is granted when any active role
		// has a matching policy.
		allowed := false
		policies, err := enforcer.GetPolicy()
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Error occurred during authorization"})
			return
		}
		for _, role := range roles {
			// Casbin subjects are case-sensitive. Match role codes exactly,
			// including letter casing.
			subject := role
			for _, policy := range policies {
				if len(policy) > 0 && policy[0] == role {
					subject = policy[0]
					break
				}
			}

			roleAllowed, err := enforcer.Enforce(subject, obj, act)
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
