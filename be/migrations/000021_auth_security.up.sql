ALTER TABLE users
 ADD COLUMN mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
 ADD COLUMN mfa_failed_attempts INTEGER NOT NULL DEFAULT 0 CHECK (mfa_failed_attempts >= 0),
 ADD COLUMN mfa_locked_until TIMESTAMPTZ;

CREATE TABLE user_mfa_credentials (
 user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 encrypted_secret TEXT NOT NULL,
 enrollment_expires_at TIMESTAMPTZ,
 confirmed_at TIMESTAMPTZ,
 last_used_step BIGINT NOT NULL DEFAULT -1
);
CREATE TABLE mfa_tokens (
 id UUID PRIMARY KEY,
 user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 purpose TEXT NOT NULL CHECK (purpose IN ('login_challenge', 'recovery_code')),
 token_hash VARCHAR(64) NOT NULL UNIQUE,
 expires_at TIMESTAMPTZ,
 consumed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK (purpose <> 'login_challenge' OR expires_at IS NOT NULL)
);
CREATE INDEX mfa_tokens_user_purpose_idx ON mfa_tokens(user_id, purpose);
