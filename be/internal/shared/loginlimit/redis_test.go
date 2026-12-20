package loginlimit

import (
	"context"
	"crypto/sha256"
	"errors"
	"fmt"
	"github.com/alicebob/miniredis/v2"
	"github.com/redis/go-redis/v9"
	"os"
	"personal-life/internal/modules/auth/domain"
	"sync"
	"testing"
	"time"
)

func status(err error) int {
	var e *domain.SecurityError
	if errors.As(err, &e) {
		return e.Status
	}
	if err != nil {
		return 500
	}
	return 0
}
func newTestLimiter(t *testing.T) (*Limiter, *miniredis.Miniredis) {
	t.Helper()
	server := miniredis.RunT(t)
	server.SetTime(time.Date(2026, 11, 29, 0, 0, 0, 0, time.UTC))
	client := redis.NewClient(&redis.Options{Addr: server.Addr(), MaxRetries: -1})
	t.Cleanup(func() { client.Close() })
	return New(client), server
}
func TestRollingWindowAndLock(t *testing.T) {
	ctx := context.Background()
	l, s := newTestLimiter(t)
	base := time.Date(2026, 11, 29, 0, 0, 0, 0, time.UTC)
	for i := 0; i < 4; i++ {
		s.SetTime(base.Add(time.Duration(i) * time.Minute))
		if err := l.Finish(ctx, "user", false); err != nil {
			t.Fatal(err)
		}
	}
	s.SetTime(base.Add(5 * time.Minute)) // Exactly five-minute-old attempt expires.
	if err := l.Finish(ctx, "user", false); err != nil {
		t.Fatal(err)
	}
	if status(l.Finish(ctx, "user", false)) != 429 {
		t.Fatal("fifth in-window failure must lock")
	}
	s.FastForward(time.Minute)
	err := l.Finish(ctx, "user", true)
	var locked *domain.SecurityError
	if !errors.As(err, &locked) || locked.RetryAfter != 840 {
		t.Fatalf("success must preserve existing lock: %v", err)
	}
	s.FastForward(14 * time.Minute)
	if err := l.Check(ctx, "user"); err != nil {
		t.Fatal(err)
	}
	if err := l.Finish(ctx, "user", false); err != nil {
		t.Fatal("history must reset after lock", err)
	}
}
func TestSuccessResetsAndFailuresExpire(t *testing.T) {
	l, s := newTestLimiter(t)
	ctx := context.Background()
	for i := 0; i < 4; i++ {
		if err := l.Finish(ctx, "a", false); err != nil {
			t.Fatal(err)
		}
	}
	if err := l.Finish(ctx, "a", true); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < 4; i++ {
		if err := l.Finish(ctx, "a", false); err != nil {
			t.Fatal(err)
		}
	}
	s.FastForward(5 * time.Minute)
	if err := l.Finish(ctx, "a", false); err != nil {
		t.Fatal(err)
	}
	if err := l.Check(ctx, "another-user"); err != nil {
		t.Fatal(err)
	}
}
func TestConcurrentFailures(t *testing.T) {
	l, _ := newTestLimiter(t)
	verifyConcurrency(t, l, fmt.Sprintf("test-%d", time.Now().UnixNano()))
}
func verifyConcurrency(t *testing.T, l *Limiter, account string) {
	t.Helper()
	var wg sync.WaitGroup
	results := make(chan error, 20)
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() { defer wg.Done(); results <- l.Finish(context.Background(), account, false) }()
	}
	wg.Wait()
	close(results)
	allowed, locked := 0, 0
	for err := range results {
		switch status(err) {
		case 0:
			allowed++
		case 429:
			locked++
		default:
			t.Fatal(err)
		}
	}
	if allowed != 4 || locked != 16 {
		t.Fatalf("allowed=%d locked=%d", allowed, locked)
	}
}
func TestRedisUnavailableFailsClosed(t *testing.T) {
	l, s := newTestLimiter(t)
	s.Close()
	if status(l.Check(context.Background(), "a")) != 503 {
		t.Fatal("expected unavailable")
	}
	if status(l.Finish(context.Background(), "a", true)) != 503 {
		t.Fatal("must not authenticate on Redis outage")
	}
}
func TestRealRedis(t *testing.T) {
	url := os.Getenv("TEST_REDIS_URL")
	if url == "" {
		t.Skip("set TEST_REDIS_URL to run against real Redis")
	}
	options, err := redis.ParseURL(url)
	if err != nil {
		t.Fatal(err)
	}
	client := redis.NewClient(options)
	defer client.Close()
	account := fmt.Sprintf("integration-%d", time.Now().UnixNano())
	l := New(client)
	verifyConcurrency(t, l, account)
	// Only delete the two isolated test keys, never flush the database.
	key := fmt.Sprintf("auth:password:{%x}", sha256.Sum256([]byte(account)))
	if err := client.Del(context.Background(), key+":failures", key+":lock").Err(); err != nil {
		t.Fatal(err)
	}
}
