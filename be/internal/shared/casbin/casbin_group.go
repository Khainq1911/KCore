package casbin

import (
	"log"

	"github.com/casbin/casbin/v3"
	gormadapter "github.com/casbin/gorm-adapter/v3"
	"gorm.io/gorm"
)

// SetupGroupCasbin initializes the Casbin enforcer for Group Authorization
func SetupGroupCasbin(db *gorm.DB, modelPath string) (*casbin.Enforcer, error) {
	// Initialize a GORM adapter
	// We might want to use a different table name for group policies to keep them separate from system policies
	// But gormadapter defaults to casbin_rule. We can either share it or configure it.
	// We will share it, but the policies will be distinguished by the policy structure (g has 4 args instead of 3).
	// Actually, gormadapter uses the same table. It's fine since the dom distinguishes group rules.
	// Keep group policies separate from API role policies. Both enforcers use
	// the same database, but they have different Casbin models and must not
	// overwrite each other's policies.
	adapter, err := gormadapter.NewAdapterByDBUseTableName(db, "", "casbin_group_rule")
	if err != nil {
		log.Printf("❌ Failed to initialize Group Casbin GORM adapter: %v", err)
		return nil, err
	}

	enforcer, err := casbin.NewEnforcer(modelPath, adapter)
	if err != nil {
		log.Printf("❌ Failed to initialize Group Casbin enforcer: %v", err)
		return nil, err
	}

	err = enforcer.LoadPolicy()
	if err != nil {
		log.Printf("❌ Failed to load group policies from database: %v", err)
		return nil, err
	}

	log.Println("✅ Group Casbin enforcer initialized successfully")
	return enforcer, nil
}
