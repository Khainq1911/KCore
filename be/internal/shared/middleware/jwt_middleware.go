package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// JWTMiddleware validates the JWT token and extracts user information
func JWTMiddleware(secretKey string) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header is required"})
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if !(len(parts) == 2 && parts[0] == "Bearer") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Authorization header format must be Bearer {token}"})
			return
		}

		tokenString := parts[1]
		token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return []byte(secretKey), nil
		})

		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			return
		}

		claims, ok := token.Claims.(jwt.MapClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
			return
		}

		// Extract claims and set in context
		if userID, ok := claims["user_id"].(string); ok {
			c.Set("user_id", userID)
		}
		
		if username, ok := claims["name"].(string); ok {
			c.Set("username", username)
		} else if email, ok := claims["email"].(string); ok {
			// Fallback to email if name is not present
			c.Set("username", email)
		}

		if role, ok := claims["role"].(string); ok {
			c.Set("role", role)
		} else if roles, ok := claims["roles"].([]interface{}); ok && len(roles) > 0 {
			if firstRole, ok := roles[0].(string); ok {
				c.Set("role", firstRole)
			}
		}

		c.Next()
	}
}
