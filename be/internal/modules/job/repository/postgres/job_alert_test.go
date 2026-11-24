package postgres

import (
	"context"
	"strings"
	"testing"
	"time"

	pg "gorm.io/driver/postgres"
	"gorm.io/gorm"
)

func TestDueAlertQuery(t *testing.T) {
	db, err := gorm.Open(pg.New(pg.Config{DSN: "host=localhost user=test dbname=test sslmode=disable"}), &gorm.Config{DryRun: true, DisableAutomaticPing: true})
	if err != nil {
		t.Fatal(err)
	}
	var query string
	var args []any
	err = db.Callback().Query().After("gorm:query").Register("test:capture", func(tx *gorm.DB) {
		query = tx.Statement.SQL.String()
		args = tx.Statement.Vars
	})
	if err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 11, 24, 1, 45, 0, 0, time.UTC)
	_, err = NewJobRepository(db).GetDueAlerts(context.Background(), now)
	if err != nil {
		t.Fatal(err)
	}
	for _, condition := range []string{"alert_enable =", "alert_sent_at IS NULL", "status IN", "start_time >", "start_time - COALESCE(alert_before_minutes, 15) * INTERVAL '1 minute' <=", "ORDER BY start_time ASC"} {
		if !strings.Contains(query, condition) {
			t.Fatalf("missing %q in %s", condition, query)
		}
	}
	if strings.Contains(query, "end_time") {
		t.Fatalf("query still uses end time: %s", query)
	}
	if len(args) != 5 || args[0] != true || args[3] != now || args[4] != now {
		t.Fatalf("unexpected parameters: %#v", args)
	}
}
