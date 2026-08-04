package casbin

import (
	"log"

	"github.com/casbin/casbin/v3"
	gormadapter "github.com/casbin/gorm-adapter/v3"
	"gorm.io/gorm"
)

// SetupCasbin initializes the Casbin enforcer with the GORM adapter
func SetupCasbin(db *gorm.DB, modelPath string) (*casbin.Enforcer, error) {
	// Initialize a GORM adapter and use it in a Casbin enforcer
	// The adapter will automatically create a table named "casbin_rule" in the database.
	adapter, err := gormadapter.NewAdapterByDB(db)
	if err != nil {
		log.Printf("❌ Failed to initialize Casbin GORM adapter: %v", err)
		return nil, err
	}

	// Initialize the enforcer with the model configuration and the database adapter
	enforcer, err := casbin.NewEnforcer(modelPath, adapter)
	if err != nil {
		log.Printf("❌ Failed to initialize Casbin enforcer: %v", err)
		return nil, err
	}

	// Load policies from the DB
	err = enforcer.LoadPolicy()
	if err != nil {
		log.Printf("❌ Failed to load policies from database: %v", err)
		return nil, err
	}

	log.Println("✅ Casbin enforcer initialized successfully")
	return enforcer, nil
}
