package postgres

import (
	"context"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"personal-life/internal/models"
)

type SecurityRepository struct{ DB *gorm.DB }

func NewSecurityRepository(db *gorm.DB) *SecurityRepository { return &SecurityRepository{db} }

// Every MFA mutation locks the user first, including challenge redemption.
// The callback returns commit=true for rejected proofs whose counters must persist.
func (r *SecurityRepository) WithUser(ctx context.Context, id uuid.UUID, fn func(*gorm.DB, *models.User) (bool, error)) error {
	var result error
	err := r.DB.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var user models.User
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&user, "id = ?", id).Error; err != nil {
			return err
		}
		commit, err := fn(tx, &user)
		if commit {
			result = err
			return nil
		}
		return err
	})
	if err != nil {
		return err
	}
	return result
}

func (r *SecurityRepository) ChallengeUser(ctx context.Context, hash string) (uuid.UUID, error) {
	var token models.MFAToken
	err := r.DB.WithContext(ctx).Where("token_hash = ? AND purpose = ?", hash, "login_challenge").First(&token).Error
	return token.UserID, err
}
