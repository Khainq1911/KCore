package middleware

import (
	"net/http"

	"github.com/casbin/casbin/v3"
	"github.com/gin-gonic/gin"
)

// GroupCasbinMiddleware is the authorization middleware for group routes.
func GroupCasbinMiddleware(enforcer *casbin.Enforcer) gin.HandlerFunc {
	return func(c *gin.Context) {
		// Extract userID from context (set by JWTMiddleware)
		userIDVal, exists := c.Get("user_id")
		if !exists {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized: missing user_id"})
			return
		}
		
		userID, ok := userIDVal.(string)
		if !ok {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Internal error: user_id is not a string"})
			return
		}

		// Extract groupID from route parameters. Try ":groupId" first, then fallback to ":id"
		groupID := c.Param("groupId")
		if groupID == "" {
			groupID = c.Param("id")
		}
		
		if groupID == "" {
			// If neither is present, we cannot authorize at group level properly.
			// Depending on route design, this might be a bad configuration if the middleware is applied.
			c.AbortWithStatusJSON(http.StatusBadRequest, gin.H{"error": "Bad Request: missing group ID in route"})
			return
		}

		// The object (requested path)
		obj := c.Request.URL.Path
		
		// The action (HTTP method)
		act := c.Request.Method

		// Check permission using Casbin with Domains (g, sub, role, dom)
		// Enforce(sub, dom, obj, act)
		allowed, err := enforcer.Enforce(userID, groupID, obj, act)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{"error": "Error occurred during group authorization"})
			return
		}

		if !allowed {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Access denied: insufficient group permissions"})
			return
		}

		// Proceed to the next handler
		c.Next()
	}
}
