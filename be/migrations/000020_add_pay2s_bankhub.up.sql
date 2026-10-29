CREATE TABLE pay2s_bankhub_connections (
 id UUID PRIMARY KEY,
 user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 state TEXT NOT NULL UNIQUE,
 customer_reference TEXT NOT NULL,
 session_id TEXT NOT NULL DEFAULT '',
 environment TEXT NOT NULL,
 application_id TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL,
 bank_id TEXT,
 hub_account_id TEXT NOT NULL DEFAULT '',
 bank_name TEXT NOT NULL DEFAULT '',
 account_number_mask TEXT NOT NULL DEFAULT '',
 expires_at TIMESTAMPTZ NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX pay2s_bankhub_user ON pay2s_bankhub_connections(user_id);
CREATE UNIQUE INDEX pay2s_bankhub_active_account ON pay2s_bankhub_connections(account_id, environment) WHERE status IN ('creating', 'pending', 'uncertain', 'linked');
CREATE UNIQUE INDEX pay2s_bankhub_linked_bank ON pay2s_bankhub_connections(environment, application_id, bank_id) WHERE status = 'linked';
