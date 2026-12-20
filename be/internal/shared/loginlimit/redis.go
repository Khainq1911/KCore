package loginlimit

import (
	"context"
	"crypto/sha256"
	"fmt"
	"personal-life/internal/modules/auth/domain"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

// All decisions use Redis time and run atomically. The hash tag also supports Redis Cluster.
const script = `
local locked = redis.call('PTTL', KEYS[2])
if locked > 0 then return math.ceil(locked / 1000) end
if ARGV[1] == 'check' then return 0 end
if ARGV[1] == 'success' then redis.call('DEL', KEYS[1]); return 0 end
local t = redis.call('TIME')
local now = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - 300000)
redis.call('ZADD', KEYS[1], now, ARGV[2])
redis.call('PEXPIRE', KEYS[1], 300000)
if redis.call('ZCARD', KEYS[1]) >= 5 then
 redis.call('SET', KEYS[2], '1', 'PX', 900000)
 redis.call('DEL', KEYS[1])
 return 900
end
return 0
`

type Limiter struct {
	client *redis.Client
	script *redis.Script
}

func New(client *redis.Client) *Limiter { return &Limiter{client, redis.NewScript(script)} }
func (l *Limiter) run(ctx context.Context, account, action string) error {
	key := fmt.Sprintf("auth:password:{%x}", sha256.Sum256([]byte(account)))
	seconds, err := l.script.Run(ctx, l.client, []string{key + ":failures", key + ":lock"}, action, uuid.NewString()).Int()
	if err != nil {
		return &domain.SecurityError{Status: 503, Message: "Dịch vụ đăng nhập tạm thời không khả dụng"}
	}
	if seconds > 0 {
		return domain.Locked(seconds)
	}
	return nil
}
func (l *Limiter) Check(ctx context.Context, account string) error {
	return l.run(ctx, account, "check")
}
func (l *Limiter) Finish(ctx context.Context, account string, success bool) error {
	action := "failure"
	if success {
		action = "success"
	}
	return l.run(ctx, account, action)
}
