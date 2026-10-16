package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"personal-life/internal/models"
	userDomain "personal-life/internal/modules/user/domain"
)

// JWTMiddleware validates the JWT token and extracts user information
func JWTMiddleware(secretKey string, userRepo userDomain.UserRepository) gin.HandlerFunc {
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
		token, err := jwt.ParseWithClaims(tokenString, &models.JwtCustomClaims{}, func(token *jwt.Token) (interface{}, error) {
			if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, jwt.ErrSignatureInvalid
			}
			return []byte(secretKey), nil
		})

		if err != nil || !token.Valid {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			return
		}

		claims, ok := token.Claims.(*models.JwtCustomClaims)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid token claims"})
			return
		}

		// Extract claims and set in context
		c.Set("user_id", claims.UserID)

		if claims.Name != "" {
			c.Set("username", claims.Name)
		} else {
			// Fallback to email if name is not present
			c.Set("username", claims.Email)
		}

		// Resolve roles from the database instead of trusting the roles embedded
		// in the JWT. Role assignments can change while an access token is still
		// valid, and authorization must reflect the current assignment.
		userID, err := uuid.Parse(claims.UserID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid user identity"})
			return
		}
		user, err := userRepo.GetWithRolesAndPermissions(c.Request.Context(), userID)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "User not found"})
			return
		}

		roles := make([]string, 0, len(user.Roles))
		for _, userRole := range user.Roles {
			if userRole.Status == "active" {
				roles = append(roles, userRole.Code)
			}
		}
		if len(roles) > 0 {
			c.Set("roles", roles)
			// Keep the singular value for existing handlers that use it.
			c.Set("role", roles[0])
		}

		c.Next()
	}
}
