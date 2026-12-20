DROP TABLE IF EXISTS mfa_tokens;
DROP TABLE IF EXISTS user_mfa_credentials;
ALTER TABLE users DROP COLUMN mfa_enabled, DROP COLUMN mfa_failed_attempts, DROP COLUMN mfa_locked_until;
