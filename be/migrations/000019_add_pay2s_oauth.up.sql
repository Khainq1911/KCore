CREATE TABLE pay2s_connections (
 id UUID PRIMARY KEY,
 user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 state TEXT NOT NULL UNIQUE,
 verifier TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL,
 tokens BYTEA,
 expires_at TIMESTAMPTZ NOT NULL,
 bank_id TEXT,
 bank_name TEXT NOT NULL DEFAULT '',
 account_number_mask TEXT NOT NULL DEFAULT '',
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX pay2s_connections_user_id ON pay2s_connections(user_id);
CREATE UNIQUE INDEX pay2s_linked_account ON pay2s_connections(account_id) WHERE status = 'linked';
CREATE UNIQUE INDEX pay2s_linked_bank ON pay2s_connections(bank_id) WHERE status = 'linked';
